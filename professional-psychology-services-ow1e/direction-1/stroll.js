(function (root, make) {
  var api = make();
  if (typeof module === "object" && module.exports) module.exports = api;
  else api.start();
})(this, function () {
  var PI = Math.PI, sin = Math.sin, cos = Math.cos;
  function f(v) { return Math.round(v * 10) / 10; }
  function rad(a) { return a * PI / 180; }
  function deg(a) { return a * 180 / PI; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function mix(a, b, t) { return a + (b - a) * t; }
  function soft(t) { t = clamp(t, 0, 1); return Math.min(1, t * t * t * (t * (t * 6 - 15) + 10)); }
  function wrap(v, n) { return ((v % n) + n) % n; }
  function visit(t, up, hold, down) { return t < 0 ? 0 : t < up ? soft(t / up) : t < up + hold ? 1 : 1 - soft((t - up - hold) / down); }
  function curve(t, k) {
    var n = k.length, i = 0;
    if (t <= k[0][0]) return k[0][1];
    if (t >= k[n - 1][0]) return k[n - 1][1];
    while (t > k[i + 1][0]) i++;
    function m(j) { var a = Math.max(0, j - 1), b = Math.min(n - 1, j + 1); return (k[b][1] - k[a][1]) / (k[b][0] - k[a][0]); }
    var h = k[i + 1][0] - k[i][0], u = (t - k[i][0]) / h, u2 = u * u, u3 = u2 * u;
    return (2 * u3 - 3 * u2 + 1) * k[i][1] + (u3 - 2 * u2 + u) * h * m(i) + (3 * u2 - 2 * u3) * k[i + 1][1] + (u3 - u2) * h * m(i + 1);
  }
  function P(p) { return p.map(function (q) { return f(q[0]) + " " + f(q[1]); }).join(" "); }
  function bone(p, len, a) { return [p[0] + len * sin(rad(a)), p[1] + len * cos(rad(a))]; }

  function limb(j, w, open) {
    var c = [], W = [], n = 5, r = 0.4, L = [], R = [], i, k, u, a, b;
    for (i = 0; i < 2; i++) {
      a = j[i]; b = j[i + 1];
      var s = i ? r : 0, e = i ? 1 : 1 - r;
      for (k = 0; k <= n; k++) { u = s + (e - s) * k / n; c.push([mix(a[0], b[0], u), mix(a[1], b[1], u)]); W.push(mix(w[i], w[i + 1], u)); }
      if (!i) {
        var A = c[n], B = [mix(b[0], j[2][0], r), mix(b[1], j[2][1], r)], wa = W[n], wb = mix(w[1], w[2], r);
        for (k = 1; k < 7; k++) {
          u = k / 7;
          c.push([(1 - u) * (1 - u) * A[0] + 2 * u * (1 - u) * b[0] + u * u * B[0], (1 - u) * (1 - u) * A[1] + 2 * u * (1 - u) * b[1] + u * u * B[1]]);
          W.push(wa + (wb - wa) * u + (w[1] - (wa + wb) / 2) * 2 * u * (1 - u));
        }
      }
    }
    c.forEach(function (p, i) {
      a = c[Math.max(0, i - 1)]; b = c[Math.min(c.length - 1, i + 1)];
      var dx = b[0] - a[0], dy = b[1] - a[1], o = W[i] / 2, h = Math.sqrt(dx * dx + dy * dy) || 1;
      L.push([p[0] - dy / h * o, p[1] + dx / h * o]); R.push([p[0] + dy / h * o, p[1] - dx / h * o]);
    });
    function cap(p, q) { var r = f(Math.sqrt((p[0] - q[0]) * (p[0] - q[0]) + (p[1] - q[1]) * (p[1] - q[1])) / 2); return "A" + r + " " + r + " 0 0 0 " + P([q]); }
    var m = c.length - 1;
    return { d: "M" + P(L) + (open ? "L" : cap(L[m], R[m]) + "L") + P(R.slice().reverse()) + cap(R[0], L[0]) + "Z", back: L, front: R };
  }
  function seam(l, w) {
    var o = [], a = l.back[0], b = l.front[0], r = f(w * 0.46), i;
    function on(p, q, t) { return [mix(p[0], q[0], t), mix(p[1], q[1], t)]; }
    for (i = 0; i < l.back.length - 1; i += 2) o.push(on(l.back[i], l.front[i], 0.05));
    return "M" + P([on(b, a, 0.05)]) + "A" + r + " " + r + " 0 0 0 " + P(o.slice(0, 1)) + "L" + P(o.slice(1));
  }

  var THIGH = 72, SHIN = 70.2, HIP = -156, ANKLE = 14, TOE = 34, HEEL = -11;
  function planted(u, a) {
    var c = cos(rad(a)), s = sin(rad(a)), q = a > 0 ? 15 + 8 * Math.min(1, a / TOE) : -8;
    return a ? [u + q - (q * c - ANKLE * s), -(q * s + ANKLE * c), a] : [u, -ANKLE, 0];
  }
  function roll(p, X, S) {
    var d = (X - p) / S;
    return d < 0 ? HEEL * soft((-d - 0.36) / 0.24) : TOE * Math.pow(clamp((d - 0.15) / 0.45, 0, 1.1), 1.5);
  }
  function foot(X, S, K, j, rest) {
    var end = K * S, p = 0, up = j ? 0.6 * S : 0, n = j, q, down, last;
    X = clamp(X, 0, end);
    for (;;) {
      last = n > K - 1;
      q = last ? end : (n + 1) * S; down = last ? end : (n + 0.4) * S;
      if (p >= end || X <= up) return planted(p + (p === 0 || p >= end ? rest : 0), p === 0 && !j ? 0 : p >= end ? roll(p, X, S) : roll(p, X, S));
      if (X < down) break;
      p = q; up = (n + 1.6) * S; n += 2;
    }
    var a = roll(p, up, S), b = roll(q, down, S), w = (X - up) / (down - up), A = planted(p + (p === 0 ? rest : 0), a), B = planted(q + (q >= end ? rest : 0), b), e = mix(w, soft(w), 0.75);
    return [mix(A[0], B[0], e), mix(A[1], B[1], soft(w)) - 5 * sin(PI * w), curve(w, [[0, a], [0.16, a * 1.08], [0.55, 9], [0.86, b * 0.9], [1, b]])];
  }
  function leg(E, k, o, j) {
    var side = j ? 3 : -3, a = foot(o.X, o.S, o.K, j, j ? 7 : -7), h = [side, HIP + o.low], n = [a[0] - o.X, a[1]];
    var dx = n[0] - h[0], dy = n[1] - h[1], d = Math.min(Math.sqrt(dx * dx + dy * dy), (THIGH + SHIN) * 0.9995);
    var q = bone(h, THIGH, deg(Math.atan2(dx, dy) + Math.acos(clamp((THIGH * THIGH + d * d - SHIN * SHIN) / (2 * THIGH * d), -1, 1))));
    E.at(k + "-foot", "translate(" + f(n[0]) + " " + f(n[1]) + ") rotate(" + f(a[2]) + ")");
    E.d(k + "-leg", limb([h, q, [n[0] + (n[0] - q[0]) * 0.04, n[1] + (n[1] - q[1]) * 0.04]], j ? [32, 25, 18] : [34, 26, 19], true).d);
  }
  function arm(E, k, s, a, b, w) {
    var e = bone(s, 47, a), h = bone(e, 43, b), l = limb([s, e, h], w), p = bone(h, 4, b);
    E.d(k + "-arm", l.d);
    E.d(k + "-seam", seam(l, w[0]));
    E.at(k + "-hand", "translate(" + f(p[0]) + " " + f(p[1]) + ") rotate(" + f(-b) + ")");
  }
  function person(E, k, o) {
    var w = o.X / o.S, swing = o.go * cos(PI * (w - 0.5)), near = -o.swing * swing, far = o.swing * swing;
    o.low = 0.8 + o.go * (3 + 2.4 * cos(2 * PI * (w - 0.5))) + (o.sink || 0);
    leg(E, k + "-far", o, 1);
    leg(E, k + "-near", o, 0);
    var at = "translate(0 " + f(o.low) + ") rotate(" + f(o.lean + 0.5 * o.go * sin(2 * PI * w)) + " 0 " + HIP + ")";
    E.at(k + "-behind", at); E.at(k + "-body", at);
    arm(E, k + "-far", [12, -241], 5 + far, 17 + far * 1.25, [21, 18, 14]);
    var p = o.point, t = o.talk;
    arm(E, k + "-near", [-12, -240], mix(mix(-3 + near, 76, p), 10, t), mix(mix(9 + near * 1.25, 102, 1 - Math.pow(1 - p, 1.4)), 74 + o.wag, t), [24, 20, 15]);
    E.on(k + "-near-open", p < 0.42); E.on(k + "-near-point", p >= 0.42);
    E.at(k + "-near-finger", "scale(" + mix(0.35, 1, soft((p - 0.42) / 0.4)).toFixed(2) + " 1)");
    E.at(k + "-head", "translate(2 -259) rotate(" + f(o.nod + 0.8 * o.go * sin(2 * PI * w + 0.7)) + ")");
  }
  function sitter(E, up, wag) {
    var a = mix(-19.6, 30, up), b = mix(65, 158, 1 - Math.pow(1 - up, 1.3)) + wag * up, s = [22, -90], e = bone(s, 50, a), h = bone(e, 44, b), l = limb([s, e, h], [23, 19, 14.4]), p = bone(h, 3, b);
    E.d("b-arm", l.d);
    E.at("b-hand", "translate(" + f(p[0]) + " " + f(p[1]) + ") rotate(" + f(-b) + ")");
  }

  var PACE = 34, EASE = 0.9, GAP = 22;
  var plans = {
    wide: { round: 156, ways: [
      { t: 5.5, dir: -1, from: 1812, to: -62, stops: [[1300, 8, "point", 3], [700, 6, "hello"]] },
      { t: 82, dir: 1, from: -62, to: 1812, stops: [[716, 6, "talk"], [944, 10, "point", 2.6]] }], hello: [30, 48.3, 82, 134] },
    middle: { round: 104, ways: [
      { t: 12, dir: -1, from: 1640, to: 500, stops: [[1200, 9, "point"], [860, 7, "talk"]] },
      { t: 66, dir: 1, from: 500, to: 1640, stops: [[740, 9, "point", 3]] }], hello: [] },
    phone: { round: 68, ways: [
      { t: 9.5, dir: -1, from: 1338, to: 638, stops: [[1000, 10, "point"]] },
      { t: 42.6, dir: 1, from: 638, to: 1338, stops: [[742, 8.6, "point", 2.2]] }], hello: [] }
  };
  function edge(x) { return curve(x, [[-20, 504], [60, 501.5], [200, 498.8], [380, 497.5], [600, 498.2], [840, 500], [950, 500.3], [1160, 499.5], [1360, 498.9], [1560, 500.1], [1650, 501.5], [1753, 504]]) + 1.4 * soft((x - 300) / 60) * soft((620 - x) / 60); }
  function along(way, t, late, k, step) {
    var from = way.from, u = t - way.t - late, i, n = way.stops.length, L, T, x, S, K, X, c, away = u < 0;
    u = Math.max(0, u);
    for (i = 0; i <= n; i++) {
      x = i < n ? way.stops[i][0] : way.to; L = Math.abs(x - from); T = L / PACE + EASE;
      K = Math.round(L / k / step); S = L / k / K;
      if (u <= T || i === n) {
        away = away || u > T;
        u = Math.min(u, T); c = Math.min(u, T - u, EASE) / EASE;
        X = u < EASE ? PACE * EASE * (Math.pow(u / EASE, 3) - Math.pow(u / EASE, 4) / 2) : u > T - EASE ? L - PACE * EASE * (Math.pow(c, 3) - Math.pow(c, 4) / 2) : PACE * (u - EASE / 2);
        return { x: from + way.dir * X, X: X / k, S: S, K: K, go: soft(Math.min(X / k, K * S - X / k) / S / 0.6), away: away, kind: "", u: 0 };
      }
      u -= T; from = x;
      if (u < way.stops[i][1]) return { x: x, X: 0, S: S, K: K, go: 0, away: away, kind: way.stops[i][2], hold: way.stops[i][3] || 3.7, u: u };
      u -= way.stops[i][1];
    }
  }
  function draw(E, plan, t) {
    var now = wrap(t, plan.round), ways = plan.ways, n = ways.length, way;
    if (now < ways[0].t) now += plan.round;
    while (ways[--n].t > now);
    way = ways[n];
    ["w", "m"].forEach(function (id) {
      var she = id === "w", first = she === (way.dir < 0), k = she ? 0.5 : 0.525;
      var o = along(way, now, first ? 0 : 0.35, k, she ? 61 : 65), x = o.x + (she ? -GAP : GAP), u = o.u, hold = o.hold;
      E.on(id, !o.away);
      if (o.away) return;
      o.swing = she ? 14 : 11;
      o.lean = she ? 1.6 : 3;
      o.nod = o.point = o.talk = o.wag = 0;
      if (o.kind === "point") {
        o.point = first ? visit(u - 0.8, 1.5, hold, 1.7) : 0;
        o.nod = first ? -4 * visit(u - 0.6, 0.9, 5, 1.2) : -5 * visit(u - 1.5, 0.9, 1.6, 0.8) + 7 * visit(u - 4.7, 0.45, 0.1, 0.5) + 5 * visit(u - 5.9, 0.4, 0.05, 0.5);
        o.lean += first ? 1.2 * visit(u - 0.8, 1.5, hold, 1.7) : 1.5 * visit(u - 1.4, 1, 3.6, 1.2);
      } else if (o.kind === "talk") {
        o.talk = first ? visit(u - 0.5, 1, 1.9, 1.1) : 0;
        o.wag = 9 * sin((u - 0.9) * 2 * PI / 1.25);
        o.nod = first ? 4 * visit(u - 0.6, 0.8, 1.6, 0.9) : 7 * visit(u - 1.8, 0.45, 0.1, 0.5) + 6 * visit(u - 3, 0.4, 0.05, 0.5);
      } else if (o.kind === "hello") {
        o.nod = first ? 11 * visit(u - 0.3, 0.8, 3, 0.9) : 9 * visit(u - 0.9, 0.9, 2.4, 0.9);
        o.lean += (first ? 5 : 3) * visit(u - 0.4, 1, 2.8, 1.1);
      }
      if (o.kind) o.sink = 0.5 * sin(u * 1.6) * visit(u - 0.3, 0.8, 90, 1);
      E.at(id, "translate(" + (Math.round(x * 100) / 100) + " " + f(edge(x) - (she ? 0.6 : 3.8)) + ") scale(" + way.dir * k + " " + k + ")");
      person(E, id, o);
    });
    var up = 0, wag = 0;
    plan.hello.forEach(function (h) { var z = wrap(t, plan.round) - h; if (z > 0 && z < 5) { up = visit(z, 1.3, 1.6, 1.4); wag = 9 * sin((z - 1.2) * 2 * PI / 0.95) * visit(z - 1.2, 0.3, 1.2, 0.4); } });
    sitter(E, up, wag);
  }
  function still(E) {
    [["w", 0.5, 1138], ["m", 0.525, 1179]].forEach(function (q) {
      var she = q[0] === "w", x = q[2];
      E.on(q[0], true);
      E.at(q[0], "translate(" + x + " " + f(edge(x) - (she ? 0.6 : 3.8)) + ") scale(" + -q[1] + " " + q[1] + ")");
      person(E, q[0], { X: 0, S: 61, K: 1, go: 0, swing: 0, lean: she ? 2.8 : 3, nod: she ? -4 : -2, point: she ? 1 : 0, talk: 0, wag: 0 });
    });
    sitter(E, 0, 0);
  }

  function pen(svg) {
    var el = {}, was = {};
    Array.prototype.forEach.call(svg.querySelectorAll("[data-k]"), function (n) { el[n.getAttribute("data-k")] = n; });
    function set(k, a, v) { if (was[k + a] !== v) { was[k + a] = v; el[k].setAttribute(a, v); } }
    return { at: function (k, v) { set(k, "transform", v); }, d: function (k, v) { set(k, "d", v); }, on: function (k, v) { set(k, "display", v ? "inline" : "none"); } };
  }
  function live(svg) {
    var boat = svg.querySelector(".s-near"), E = pen(svg), on = false, id = 0, was = -1, plan;
    function size() {
      var w = svg.getBoundingClientRect().width / innerWidth;
      plan = plans[w > 2.4 ? "phone" : w > 1.3 ? "middle" : "wide"]; was = -1;
    }
    function frame() {
      id = 0;
      if (!on) return;
      var a = boat.getAnimations()[0], t = a && a.effect ? (a.currentTime - a.effect.getTiming().delay) / 1000 : -1;
      if (t >= 0 && t !== was) { was = t; draw(E, plan, t); }
      id = requestAnimationFrame(frame);
    }
    addEventListener("resize", size);
    new IntersectionObserver(function (e) {
      on = e[e.length - 1].isIntersecting;
      if (on && !id) { size(); frame(); }
    }, { rootMargin: "300px 0px 300px 0px" }).observe(svg);
  }
  return {
    draw: draw, still: still, plans: plans, foot: foot, along: along, person: person,
    start: function () {
      if (matchMedia("(prefers-reduced-motion: reduce)").matches || !Element.prototype.getAnimations) return;
      Array.prototype.forEach.call(document.querySelectorAll("svg.river"), live);
    }
  };
});
