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
  function nums(s) { return s.trim().split(/[\s,]+/).map(Number); }
  function turn(a, b, t) {
    var v = a.map(function (x, i) { return f(mix(x, b[i], t)); }), d = "M" + v[0] + " " + v[1], i;
    for (i = 2; i < v.length; i += 6) d += "C" + v.slice(i, i + 6).join(" ");
    return d + "Z";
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
      var x = (p[0] + q[0]) / 2, y = (p[1] + q[1]) / 2, z = Math.sqrt((p[0] - q[0]) * (p[0] - q[0]) + (p[1] - q[1]) * (p[1] - q[1])) / 2, t = Math.atan2(p[1] - y, p[0] - x);
      return [1, 2, 3, 4, 5, 6, 7].map(function (k) { return [x + z * cos(t - PI * k / 8), y + z * sin(t - PI * k / 8)]; });
    }
    var m = c.length - 1, pts = L.concat(open ? [] : cap(L[m], R[m]), R.slice().reverse(), open ? [] : cap(R[0], L[0]));
    return { d: "M" + P(pts) + "Z", back: L, front: R };
  }
  function seam(l, a, b, inset, front) {
    var n = l.back.length, o = [], A = front ? l.front : l.back, B = front ? l.back : l.front;
    for (var i = Math.round(a * n); i < Math.round(b * n); i += 2) o.push([mix(A[i][0], B[i][0], inset || 0.07), mix(A[i][1], B[i][1], inset || 0.07)]);
    return "M" + P(o);
  }

  var SKULL = [nums("-17 -10 -17 -24 -8 -30 2 -30 11 -30 17 -23 17 -13 17.4 -10 17.6 -6 17.4 -3 17.4 -1 17.2 0 17 1.6 17 3 16.8 5 16.2 6.6 15.8 8 15.2 9.6 14.4 11 12.6 14 8 16 2 16 -4 16 -10 14 -13.4 9 -16 4 -17 -4 -17 -10"),
    nums("-15 -14 -14 -27 0 -31 10 -27 17 -24 19 -17 18 -11 18.4 -8.6 22.6 -4 23.4 -1.4 23.6 .6 20 1 19 1.6 20 3.6 20.4 5 19 6.4 20 8 19.6 10 18.4 11 18.6 15 17 19.6 12 20.4 6 21 0 18 -5 13 -12 8 -16 -4 -15 -14")];
  var SHORT = [nums("18.4 -8 19.6 -24 11 -34.6 0 -34.6 -11 -34.6 -19.6 -24 -18.4 -8 -18 -1 -14 8 -10 11 -6 12.6 0 12.8 4 12.6 8 12.4 10 11.6 11.4 10 14 7 16.4 2 17.6 -3 18 -5 18.3 -6.6 18.4 -8"),
    nums("17.5 -18 17 -27 8 -34.5 -3 -34 -15 -33.5 -22 -24 -21 -12 -20.4 -5 -18 2 -14 8 -12 9.6 -9 9 -7.6 6 -7 1 -6.6 -3 -5 -6 -1 -7 3 -8 5 -13 8 -18 13 -19 17.5 -18")];
  var LONG = [nums("19.5 -10 20 -27 11 -36 0 -36 -11 -36 -20 -27 -20.5 -10 -22 6 -25 20 -23 36 -14 43 8 43 20 38 24 33 23 22 22 12 21 4 20 -2 19.7 -5 19.6 -7 19.5 -8.6 19.5 -10"),
    nums("16.5 -19 16 -30 4 -36.5 -7 -35 -21 -33 -27 -20 -27 -6 -27 8 -31 20 -29 37 -23 43 -12 43 -5 38 -3 28 -1.4 18 -.6 9 0 0 1 -8 4 -13 8 -18 12 -20 16.5 -19")];
  function headBack(E, k, o, hair, col) {
    var t = o.turn;
    E.g(k + "-ear2", "translate(" + f(mix(-18.4, -13, t)) + " 0)", function () { E.s(k + "-ear"); });
    E.p(k + "-skull", turn(SKULL[0], SKULL[1], t), col.skin);
    var e = clamp((t - 0.72) / 0.2, 0, 1);
    E.g(k + "-face", "translate(" + f((1 - t) * 9) + " 0) scale(" + mix(0.4, 1, e).toFixed(2) + " 1)", function () { E.s(k + "-face"); }, e < 0.05);
    if (hair === SHORT) E.g(k + "-ear1", "translate(" + f(mix(18.4, -3, soft(t))) + " " + f(mix(0, .6, t)) + ")", function () { E.s(k + "-ear"); }, t > 0.02 && t < 0.35);
    E.p(k + "-hair", turn(hair[0], hair[1], t), col.hair);
    if (hair === SHORT) E.g(k + "-ear3", "translate(" + f(mix(18.4, -3, soft(t))) + " " + f(mix(0, .6, t)) + ")", function () { E.s(k + "-ear"); }, t < 0.35);
    else {
      E.l(k + "-lock1", "M" + f(mix(-9, -15, t)) + " -22C" + f(mix(-13, -21, t)) + " -4 " + f(mix(-13, -20, t)) + " 14 " + f(mix(-11, -18, t)) + " 33", col.lock, 1.5);
      E.l(k + "-lock2", "M" + f(mix(5, -4, t)) + " -25C" + f(mix(8, -9, t)) + " -6 " + f(mix(8, -9, t)) + " 12 " + f(mix(6, -10, t)) + " 35", col.lock, 1.5);
    }
  }
  function armBack(E, k, s, a, w, col, hand, side, away) {
    var l = limb([s, a.e, a.w], w);
    E.g(k + "-hand", "translate(" + f(a.w[0]) + " " + f(a.w[1]) + ") rotate(" + f(a.r) + ") scale(" + side + " 1)", function () { E.s(hand); }, away);
    E.p(k + "-arm", l.d, col[0]);
    E.l(k + "-fold", seam(l, 0.03, 0.62, 0.06, side > 0 ? false : true), col[1], 1.5);
  }
  function woman(E, o) {
    var lean = o.lean || 0;
    E.s("f-seat");
    E.g("f-body", "rotate(" + f(lean) + " 0 -8)", function () {
      E.s("f-neck"); E.s("f-torso");
      var s = 1;
      armBack(E, "f-l", [-25.5, -91], { e: [-40, -49], w: [-43 + lean * 0.2, -8 - lean * 0.5], r: 4 }, [19, 16, 12], ["#8ba0c8", "#6f86b2"], "f-hand", -1);
      armBack(E, "f-r", [25.5, -91], { e: [39.5, -49], w: [41 + lean * 0.2, -8 + lean * 0.5], r: -4 }, [19, 16, 12], ["#8ba0c8", "#6f86b2"], "f-hand", 1);
      E.g("f-head", "translate(0 -136) rotate(" + f(o.nod * 1) + " -2 20)", function () { headBack(E, "f", o, LONG, { skin: "#f3cdb2", hair: "#b9744a", lock: "#a26240" }); });
    });
  }
  function man(E, o) {
    var lean = o.lean || 0, u = o.lift || 0;
    E.s("m-seat");
    E.g("m-body", "rotate(" + f(lean) + " 0 -8)", function () {
      var far = limb([[-29, -93.5], [-45, -52], [-16, -38]], [22, 19, 15]);
      E.p("m-l-arm", far.d, "#e9eedf");
      E.s("m-neck"); E.s("m-torso");
      var b = mix(5.5, 153, soft(u * 1.05)), out = sin(rad(b)), a = mix(15.5, 19, u) - 9 * out * out, e = bone([30, -95.5], 47.5, rad(a)), w = bone(e, 42 - 4.5 * out * out, rad(b));
      armBack(E, "m-r", [30, -95.5], { e: e, w: w, r: b < 40 ? -4 : 0 }, [21, 18, 13], ["#e9eedf", "#c3ccb0"], "m-hand", 1, b > 90);
      E.g("m-open", "translate(" + f(w[0]) + " " + f(w[1]) + ") rotate(" + f(180 - b) + ")", function () { E.s("m-open"); }, b <= 90);
      E.g("m-head", "translate(0 -140.5) scale(-1 1) rotate(" + f(o.nod) + " -2 20)", function () { headBack(E, "m", o, SHORT, { skin: "#8a5a3c", hair: "#2f2725" }); });
    });
    E.s("m-front");
  }
  function egret(E, o) {
    function go(p, l, d) { return [p[0] + l * cos(rad(d)), p[1] - l * sin(rad(d))]; }
    var d = o.dip, p = [21, -66], a = curve(d, [[0, 62], [1, 12]]), b = curve(d, [[0, 122], [0.4, 84], [1, -38]]) + (o.sway || 0), c = curve(d, [[0, 78], [0.4, 48], [1, -52]]) + (o.sway || 0) * 0.7;
    var q = go(p, 20, a), r = go(q, 26, b), h = go(r, 22, c), v = curve(d, [[0, 4], [1, 58]]) + (o.look || 0);
    E.s("e-legs");
    E.g("e-lean", "rotate(" + f(5 * d) + " 0 -46)", function () {
      E.s("e-body");
      E.p("e-neck", limb([p, q, r, h], [15, 9.4, 7, 6.6]).d, "#ffffff");
      E.g("e-head", "translate(" + f(h[0]) + " " + f(h[1]) + ") rotate(" + f(v) + ")", function () { E.s("e-head"); });
    });
  }
  function gull(E, k, o) {
    var y = -11 * o.w, m = 3 - 6 * o.w;
    E.g(k, "translate(" + f(o.x) + " " + f(o.y) + ") rotate(" + f(o.r) + ") scale(" + o.s + ")", function () {
      E.p(k + "-wing", "M0 0C-5 " + f(m - 6) + " -11 " + f(y * 0.8 - 5) + " -17 " + f(y * 0.75 - 1) + "C-21 " + f(y * 0.9) + " -25 " + f(y + 4) + " -29 " + f(y + 9) + "C-23 " + f(y * 0.8 + 5) + " -10 " + f(y * 0.4 + 3) + " 0 5C10 " + f(y * 0.4 + 3) + " 23 " + f(y * 0.8 + 5) + " 29 " + f(y + 9) + "C25 " + f(y + 4) + " 21 " + f(y * 0.9) + " 17 " + f(y * 0.75 - 1) + "C11 " + f(y * 0.8 - 5) + " 5 " + f(m - 6) + " 0 0Z", "#ffffff");
      E.s("gull");
    });
  }
  function drawHero(E, q) {
    E.g("cat", "translate(" + f(q.cat.x) + " " + f(q.cat.y) + ") rotate(" + q.cat.r.toFixed(2) + ")", function () { E.s("cat"); });
    E.g("cat2", "translate(" + f(q.cat2.x) + " " + f(q.cat2.y) + ") rotate(" + q.cat2.r.toFixed(2) + ")", function () { E.s("cat2"); });
    q.gulls.forEach(function (g, i) { gull(E, "gl" + i, g); });
    E.g("eg", "translate(520 826) scale(1.36)", function () { egret(E, q.egret); });
    E.s("dock");
    E.g("m", "translate(1340 754) scale(1.48)", function () { man(E, q.man); });
    E.g("f", "translate(1175 754) scale(1.48)", function () { woman(E, q.woman); });
    E.s("near");
  }
  function heroAt(t) {
    var L = 22, u = wrap(t + 5, L);
    var m = visit(u - 1.2, 1.3, 5.2, 1.5) + visit(u - 14.2, 1.2, 3.6, 1.4), w = 1 - visit(u - 9.4, 1.4, 2.6, 1.3), nod = 6 * visit(wrap(u - 4.4, L), 0.5, 0.1, 0.6) + 5 * visit(wrap(u - 5.8, L), 0.45, 0.05, 0.55) + 5 * visit(wrap(u - 16.6, L), 0.5, 0.1, 0.6);
    function gl(a, k, s) {
      var p = t * 0.16 * k + a, x = 1250 + 330 * sin(p), y = 250 + 70 * sin(p * 2 + a * 1.7), b = wrap(t * 0.32 + a, 1), flap = b < 0.55 ? sin(t * 8.4 + a * 5) * soft(Math.min(b, 0.55 - b) * 6) : 0;
      return { x: x, y: y, r: 11 * cos(p) * cos(p * 2 + a * 1.7), s: s, w: 0.25 + 0.75 * flap };
    }
    var e = wrap(t - 6, 15);
    return {
      cat: { x: -140 + wrap(t * 7 + 690, 2120), y: 580 + 1.2 * sin(t * 1.1), r: 0.9 * sin(t * 0.9) }, cat2: { x: 1920 - wrap(t * 4.6 + 880, 2080), y: 571 + 0.7 * sin(t * 1.3 + 1), r: 0.7 * sin(t * 0.8 + 2) },
      gulls: [gl(1.1, 1, 0.92), gl(3.4, 0.86, 0.72), gl(5.2, 1.1, 0.6)],
      egret: { dip: visit(e, 1.7, 0.7, 1.9), sway: (2.4 * sin(t * 0.8) + 1.2 * sin(t * 0.33)) * (1 - visit(e, 1.7, 0.7, 1.9)), look: 5 * sin(t * 0.41) },
      woman: { turn: clamp(w, 0, 1), nod: nod, lean: 1.4 * sin(t * 0.42) + 1.2 * w },
      man: { turn: clamp(m, 0, 1), nod: 3.5 * visit(wrap(u - 3, L), 0.6, 0.2, 0.7), lean: 1.2 * sin(t * 0.37 + 2) - 0.8 * m, lift: visit(u - 2.6, 1.25, 1.7, 1.35) }
    };
  }

  function side(E, k, x, y, flip, a, inner) { E.g(k, "translate(" + x + " " + y + ") scale(" + flip + " 1) rotate(" + f(a) + ")", inner); }
  function drawRoom(E, q) {
    E.s("room-back");
    E.g("mo", "translate(372 424) scale(1.25)", function () {
      E.s("mo-legs");
      E.g("mo-body", "rotate(" + f(q.lean) + " 0 -8)", function () {
        var a = limb([[25, -90], [64, -66], [104, -61]], [19, 16, 12]), b = limb([[-25, -90], [-44, -45], [-22, -9]], [19, 16, 12]);
        E.p("mo-r-arm", a.d, "#f0cf84");
        E.s("mo-neck"); E.s("mo-torso");
        E.g("mo-l-hand", "translate(-22 -9) rotate(24)", function () { E.s("mo-hand"); });
        E.p("mo-l-arm", b.d, "#f0cf84");
        E.l("mo-l-fold", seam(b, 0.06, 0.98, 0.05, true), "#d3ab58", 1.5);
        side(E, "mo-head", 0, -131, 1, q.mom, function () { E.s("mo-head"); });
      });
    });
    E.g("so", "translate(486 424) scale(1.25)", function () {
      [0, 1].forEach(function (i) {
        E.g("so-leg" + i, "translate(" + (i ? 14 : -14) + " " + f(12 - 7 * q.kick[i]) + ")", function () {
          E.s("so-shin");
          E.g("so-shoe" + i, "translate(0 44) scale(" + (1 + 0.1 * q.kick[i]).toFixed(3) + ")", function () { E.s("so-shoe"); });
        });
      });
      E.s("so-lap");
      E.g("so-body", "rotate(" + f(q.sway) + " 0 -6)", function () {
        E.s("so-neck"); E.s("so-torso");
        side(E, "so-head", 0, -96, -1, q.boy, function () { E.s("so-head"); });
        E.g("so-pillow", "translate(0 " + f(-33 - 1.6 * q.hug) + ") scale(" + (1 - 0.035 * q.hug).toFixed(3) + " " + (1 + 0.02 * q.hug).toFixed(3) + ")", function () { E.s("pillow"); });
        [-1, 1].forEach(function (d) {
          var k = d < 0 ? "so-l" : "so-r", w = [d * (9 - 3 * q.hug), d < 0 ? -20 : -27], l = limb([[d * 17, -62], [d * (31 - 2 * q.hug), -35], w], [15, 13, 10]);
          E.g(k + "-hand", "translate(" + f(w[0]) + " " + f(w[1]) + ") scale(" + -d + " 1) rotate(-14)", function () { E.s("so-hand"); });
          E.p(k + "-arm", l.d, "#8fb1d6");
          E.l(k + "-fold", seam(l, 0.04, 0.56, 0.07, d < 0), "#6d92bb", 1.4);
        });
        E.g("mo-r-hand", "translate(17 -61) rotate(" + f(q.pat) + ")", function () { E.s("mo-hand2"); });
      });
    });
  }
  function roomAt(t) {
    var L = 13, u = wrap(t, L), k = visit(wrap(t, 7.4) - 1, 0.6, 3.6, 0.9), p = visit(u - 8.2, 0.5, 1.4, 0.6);
    return {
      lean: 1.1 * sin(t * 0.5), mom: 8 + 6 * visit(u - 2.2, 0.55, 0.1, 0.6) + 5 * visit(u - 3.7, 0.5, 0.1, 0.6) + 1.5 * sin(t * 0.6),
      boy: -9 - 9 * visit(u - 5.2, 1, 2.6, 1.1) + 1.4 * sin(t * 0.7 + 1), sway: 1.3 * sin(t * 0.62 + 2), hug: visit(u - 6, 0.8, 1.2, 1),
      kick: [k * (0.5 - 0.5 * cos(t * 2.7)), k * (0.5 + 0.5 * cos(t * 2.7))], pat: 7 * p * (0.5 - 0.5 * cos((u - 8.2) * 5.6))
    };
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
  function walker(E, k, X, c, near, far) {
    var w = cos(PI * X / S), at = bodyAt(X);
    function arm(id, s, hand, sw, col, W) {
      var a = rad(sw[0]), b = a + rad(sw[1]), e = hand ? joint(s, hand, 48, 43, -1) : bone(s, 48, a), h = hand || bone(e, 43, b);
      if (hand) b = Math.atan2(h[0] - e[0], h[1] - e[1]);
      var l = limb([s, e, h], W), q = bone(h, 4, b);
      E.g(k + "-hand" + id, "translate(" + f(q[0]) + " " + f(q[1]) + ") rotate(" + f(-deg(b)) + ")", function () { E.s(k + "-hand"); });
      E.p(k + "-arm" + id, l.d, col);
      return l;
    }
    E.g(k + "-behind", at, function () { arm(2, [4, -235], far, [3 + 19 * w, 20 + 9 * w], c.sleeve2, [21, 18, 14]); });
    stride(E, k, X, 1, -2, c.w || [34, 25, 17], c.leg2);
    stride(E, k, X, 0, 4, c.w ? c.w.map(function (v) { return v + 2; }) : [37, 28, 18], c.leg);
    E.g(k + "-front", at, function () {
      E.s(k + "-body");
      var l = arm(1, [-4, -234], near, [4 - 17 * w, 18 - 8 * w], c.sleeve, [25, 21, 16]);
      E.l(k + "-fold", seam(l, 0.06, 0.98), c.line, 2);
      E.g(k + "-head", "translate(3 -269) rotate(" + f((c.look || 0) + 0.9 * sin(2 * PI * X / S + 0.6)) + " -3 17)", function () { E.s(k + "-head"); });
    });
  }
  function gardener(E, o) {
    E.s("v-legs");
    E.g("v-top", "rotate(" + f(2 + 4 * o.pour) + " 0 -150)", function () {
      var u = o.pour, can = [46 + 6 * u, -176 - 12 * u], tip = 4 + 27 * u, n = [can[0] - 4, can[1] - 2], g = [can[0] + 15 * cos(rad(tip)) - 34 * sin(rad(tip)), can[1] + 15 * sin(rad(tip)) + 34 * cos(rad(tip))];
      var far = limb([[5, -234], joint([5, -234], g, 48, 43, 1), g], [21, 17, 13]), l = limb([[-4, -233], joint([-4, -233], n, 48, 43, -1), n], [25, 20, 15]);
      E.p("v-arm2", far.d, "#87a08f");
      E.s("v-body");
      E.g("v-can", "translate(" + f(can[0]) + " " + f(can[1]) + ") rotate(" + f(tip) + ")", function () { E.s("v-can"); });
      E.g("v-hand1", "translate(" + f(n[0]) + " " + f(n[1]) + ") rotate(" + f(-52 + 10 * u) + ")", function () { E.s("v-hand"); });
      E.p("v-arm1", l.d, "#a3bba9");
      E.l("v-fold", seam(l, 0.06, 0.96), "#7f9a89", 2);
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
  var K = 0.262, KID = 0.62;
  function drawStreet(E, q) {
    q.birds.forEach(function (b, i) { bird(E, "b" + i, b); });
    E.s("town");
    E.g("v", "translate(921 403) scale(-0.25 0.25)", function () { gardener(E, q.v); });
    E.s("walk");
    E.g("w", "translate(" + f(q.wx) + " 428) scale(" + K + ")", function () { walker(E, "w", q.wX, { sleeve: "#8ba0c8", sleeve2: "#7288b4", line: "#6f86b2", leg: "#4f5a78", leg2: "#434d69" }); });
    var H = [13 + 1.5 * sin(PI * q.dX / S), -146], c = into(q.dX / KID, [(outOf(q.dX, H)[0] - 46) / KID, (outOf(q.dX, H)[1] - 6) / KID]);
    E.g("d", "translate(" + f(q.dx) + " 430) scale(" + -K + " " + K + ")", function () { walker(E, "d", q.dX, { sleeve: "#e6eadb", sleeve2: "#ccd3bd", line: "#b9c2a6", leg: "#6f7f9f", leg2: "#5f6f8f", look: 7 * q.look }, H); });
    E.g("c", "translate(" + f(q.dx - 46 * K) + " 431.4) scale(" + f(-K * KID * 1000) / 1000 + " " + f(K * KID * 1000) / 1000 + ")", function () { walker(E, "c", q.dX / KID, { sleeve: "#eab54f", sleeve2: "#d19c3a", line: "#c08c2d", leg: "#7f9ac6", leg2: "#6c87b3", look: -11 * q.look }, null, c); });
  }
  function streetAt(t) {
    var u = wrap(t + 1, 8), pour = visit(u - 0.6, 1.3, 3.6, 1.2), a = wrap(t * 32 + 560, 2060) - 130, b = 1930 - wrap(t * 25 + 760, 2060);
    function fly(p, k, s, cx, y0) {
      var z = t * 0.2 * k + p, bt = wrap(t * 0.36 + p, 1), flap = bt < 0.6 ? sin(t * 9 + p * 5) * soft(Math.min(bt, 0.6 - bt) * 6) : 0;
      return { x: cx + 170 * sin(z), y: y0 + 26 * sin(z * 2 + p), r: 9 * cos(z) * cos(z * 2 + p), s: s, w: 0.25 + 0.75 * flap };
    }
    return {
      birds: [fly(0.4, 1, 0.62, 520, 118), fly(2.3, 0.85, 0.5, 1190, 92)],
      v: { pour: pour, nod: 4 * pour + 1.5 * sin(t * 0.7), drip: 3 * sin(t * 13) },
      wx: a, wX: a / K, dx: b, dX: (1930 - b) / K, look: visit(wrap(t, 9) - 1.5, 0.8, 2.6, 0.9)
    };
  }

  var scenes = { hero: { draw: drawHero, at: heroAt, still: 19.55 }, room: { draw: drawRoom, at: roomAt, still: 0.6 }, street: { draw: drawStreet, at: streetAt, still: 3.4 } };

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
