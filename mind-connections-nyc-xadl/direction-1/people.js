(function (root, make) {
  var api = make();
  if (typeof module === "object" && module.exports) module.exports = api;
  else { root.Talk = api; api.start(); }
})(this, function () {
  var PI = Math.PI, sin = Math.sin, cos = Math.cos;
  function f(v) { return Math.round(v * 10) / 10; }
  function f2(v) { return Math.round(v * 100) / 100; }
  function rad(a) { return a * PI / 180; }
  function mix(a, b, t) { return a + (b - a) * t; }
  function soft(t) { t = Math.max(0, Math.min(1, t)); return t * t * t * (t * (t * 6 - 15) + 10); }
  function curve(t, k) {
    var n = k.length, i = 0;
    if (t <= k[0][0]) return k[0][1];
    if (t >= k[n - 1][0]) return k[n - 1][1];
    while (t > k[i + 1][0]) i++;
    return mix(k[i][1], k[i + 1][1], soft((t - k[i][0]) / (k[i + 1][0] - k[i][0])));
  }
  function P(p) { return p.map(function (q) { return f(q[0]) + " " + f(q[1]); }).join(" "); }
  function curl(p, shut) {
    var n = p.length, d, i, a, b;
    function m(a, b) { return f2((a[0] + b[0]) / 2) + " " + f2((a[1] + b[1]) / 2); }
    if (shut) { d = "M" + m(p[n - 1], p[0]); for (i = 0; i < n; i++) { a = p[i]; b = p[(i + 1) % n]; d += "Q" + f2(a[0]) + " " + f2(a[1]) + " " + m(a, b); } return d + "Z"; }
    d = "M" + f2(p[0][0]) + " " + f2(p[0][1]);
    for (i = 1; i < n - 1; i++) d += "Q" + f2(p[i][0]) + " " + f2(p[i][1]) + " " + (i === n - 2 ? f2(p[n - 1][0]) + " " + f2(p[n - 1][1]) : m(p[i], p[i + 1]));
    return d;
  }
  function limb(j, w, open) {
    var c = [], W = [], n = 4, r = 0.42, L = [], R = [], i, k, u, a, b, q, h;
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
    return { d: open ? curl(L) + curl(R.slice().reverse()).replace("M", "L") + "Z" : curl(pts, 1), back: L, front: R };
  }
  function seam(l, a, b, inset, side) {
    var n = l.back.length, o = [], A = side ? l.front : l.back, B = side ? l.back : l.front;
    for (var i = Math.round(a * n); i < Math.round(b * n); i++) o.push([mix(A[i][0], B[i][0], inset || 0.08), mix(A[i][1], B[i][1], inset || 0.08)]);
    return curl(o);
  }
  function bone(p, len, a) { return [p[0] + len * sin(rad(a)), p[1] + len * cos(rad(a))]; }
  function arm(s, a, b, ha, la, lb, w) {
    var e = bone(s, la, a), h = bone(e, lb, b), l = limb([s, e, h], w);
    return { d: l.d, l: l, h: h, r: 90 - b + ha };
  }

  function reach(s, h, la, lb, side) {
    var dx = h[0] - s[0], dy = h[1] - s[1], d = Math.min(la + lb - 0.5, Math.sqrt(dx * dx + dy * dy)), a = Math.acos((la * la + d * d - lb * lb) / (2 * la * d)), t = Math.atan2(dy, dx) + side * a;
    return [s[0] + la * cos(t), s[1] + la * sin(t)];
  }

  function paintReader(E, t) {
    var u = ((t % 13) + 13) % 13;
    var low = curve(u, [[6, 0], [7.4, 1], [9.8, 1], [11.4, 0], [13, 0]]);
    var line = (1 - low) * sin(u * 1.45), px = 3 * low, py = 7 * low + 1.2 * (1 - low) * sin(u * .9666), k = 8 * low;
    E.a("rd-paper", "transform", "translate(" + f(px) + " " + f(py) + ") rotate(" + f(k) + " 44 -46)");
    function on(x, y) { var c = cos(rad(k)), s = sin(rad(k)); return [44 + (x - 44) * c - (y + 46) * s + px, -46 + (x - 44) * s + (y + 46) * c + py]; }
    var h = on(30.5, -65), s = [-22, -90], e = reach(s, h, 45, 40, 1), l = limb([s, e, h], [24, 20, 14]), r = Math.atan2(h[1] - e[1], h[0] - e[0]) * 180 / PI + 24;
    E.a("rd-near", "d", l.d); E.a("rd-near-l", "d", seam(l, .06, .95, .08));
    r = "translate(" + f(h[0]) + " " + f(h[1]) + ") rotate(" + f(r) + ")"; E.a("rd-palm", "transform", r); E.a("rd-hand", "transform", r);
    h = on(96, -119); s = [20, -90]; e = reach(s, h, 52, 48, 1);
    E.a("rd-far", "d", limb([s, e, h], [21, 18, 13]).d);
    E.a("rd-far-h", "transform", "translate(" + f(h[0]) + " " + f(h[1]) + ") rotate(" + f(Math.atan2(h[1] - e[1], h[0] - e[0]) * 180 / PI + 30) + ")");
    E.a("rd-head", "transform", "rotate(" + f(mix(21, 2, low) + 1.2 * line) + ")");
    E.a("rd-eyes", "transform", "translate(" + f(.8 * line + 1.2 * (1 - low)) + " " + f(mix(2.6, -.2, low)) + ")");
    E.a("rd-mouth", "d", low > .02 ? "M9.4 " + f(-10.8 - .5 * low) + "Q13.8 " + f(-7.6 + .6 * low) + " 18 " + f(-11 - .7 * low) + "C16.5 " + f(-8 + 1.6 * low) + " 11 " + f(-7.700 + 1.8 * low) + " 9.4 " + f(-10.8 - .5 * low) + "Z" : "M9.4 -10.8Q13.8 -7.6 18 -11C16.5 -8 11 -7.7 9.4 -10.8Z");
    E.a("rd-foot", "transform", "rotate(" + f(-7 * Math.pow(sin(u * .9666), 2)) + " 7.5 14.4)");
  }

  var T = 16;
  function pose(t) {
    t = ((t % T) + T) % T;
    var up = curve(t, [[0.2, 0], [1.7, 1], [2.9, .62], [4.1, 1], [5.3, .7], [6.3, .92], [8, 0], [T, 0]]);
    var his = curve(t, [[0.2, 0], [1.6, 1], [6.6, 1], [8.2, 0], [T, 0]]);
    var hisNod = curve(t, [[9.4, 0], [10, 1], [10.7, .2], [11.4, .85], [12.4, 0], [T, 0]]);
    var herNod = curve(t, [[2.2, 0], [2.8, 1], [3.5, .15], [4.2, .9], [5.2, 0], [T, 0]]);
    var her = curve(t, [[8.2, 0], [9.6, 1], [13.6, 1], [15.2, 0], [T, 0]]);
    var hup = curve(t, [[8.3, 0], [9.9, 1], [11.2, .66], [12.5, 1], [13.7, .8], [15.3, 0], [T, 0]]);
    return { t: t, up: up, his: his, hisNod: hisNod, herNod: herNod, her: her, hup: hup,
      hisTalk: t > 0.9 && t < 6.9 ? Math.abs(sin(t * 5.2)) * (0.55 + 0.45 * sin(t * 1.9)) : 0,
      herTalk: t > 8.9 && t < 14 ? Math.abs(sin(t * 5.4)) * (0.55 + 0.45 * sin(t * 2.3 + 1)) : 0 };
  }
  function mouth(o) {
    if (o < 0.12) return "M9.4 -10.8Q13.8 -7.2 18 -11C16.500 -8.300 11 -8 9.400 -10.800Z";
    var d = 2.4 + 3.4 * o;
    return "M10 -11.700Q13.800 -10.900 17.600 -11.900C" + f(17.2) + " " + f(-11.9 + d * 1.3) + " " + f(10.8) + " " + f(-11.6 + d * 1.4) + " 10 -11.700Z";
  }
  function paint(E, t) {
    var p = pose(t), a;
    var hl = 1.2 * p.his;
    E.a("he-up", "transform", "rotate(" + f(3 + hl) + ")");
    a = arm([21, -91], mix(-3, 37, p.up), mix(77, 118, p.up), mix(15, -8, p.up), 45, 42, [22, 18.5, 13.5]);
    E.a("he-far", "d", a.d); E.a("he-far-l", "d", seam(a.l, .1, .97, .1));
    E.a("he-far-h", "transform", "translate(" + f(a.h[0]) + " " + f(a.h[1]) + ") rotate(" + f(a.r) + ")");
    a = arm([-22, -90], 0 - 1.2 * p.his, 74 - 1.4 * p.his, 12, 48, 43, [25, 20.5, 14.5]);
    E.a("he-near", "d", a.d); E.a("he-near-l", "d", seam(a.l, .05, .97, .07)); E.a("he-near-m", "d", seam(a.l, .16, .5, .05, 1));
    E.a("he-near-h", "transform", "translate(" + f(a.h[0]) + " " + f(a.h[1]) + ") rotate(" + f(a.r) + ")");
    E.a("he-head", "transform", "rotate(" + f(-2 + 1.6 * p.his + 5 * p.hisNod + 1.3 * p.his * sin(t * 1.35)) + ")");
    E.a("he-mouth", "d", mouth(p.hisTalk));
    E.a("she-up", "transform", "rotate(" + f(-3 + 2 * p.her) + ")");
    a = arm([19, -88], mix(-9, 32, p.hup), mix(79, 124, p.hup), mix(16, -14, p.hup), 42, 39, [19.5, 16.5, 12]);
    E.a("she-far", "d", a.d); E.a("she-far-l", "d", seam(a.l, .1, .97, .1));
    E.a("she-far-h", "transform", "translate(" + f(a.h[0]) + " " + f(a.h[1]) + ") rotate(" + f(a.r) + ")");
    E.a("she-head", "transform", "rotate(" + f(1 + 5.5 * p.herNod + 1.4 * p.her * sin(t * 1.2 + 1)) + ")");
    E.a("she-mouth", "d", mouth(p.herTalk));
  }
  var runs = [];
  function run(box, draw, from) {
    if (!box) return;
    var map = {}, on = false, t0 = 0, now_ = from, id = 0;
    box.querySelectorAll("[data-j]").forEach(function (e) { map[e.getAttribute("data-j")] = e; });
    var E = { a: function (k, n, v) { if (map[k]) map[k].setAttribute(n, v); } };
    function step(now) { if (!on) return; now_ += Math.min(60, now - t0) / 1000; t0 = now; draw(E, now_); id = requestAnimationFrame(step); }
    function go(v) { if (v === on) return; on = v; cancelAnimationFrame(id); if (on) { t0 = performance.now(); id = requestAnimationFrame(step); } }
    new IntersectionObserver(function (e) { go(e[e.length - 1].isIntersecting); }).observe(box);
    runs.push(function (t) { on = false; cancelAnimationFrame(id); now_ = t; draw(E, t); });
  }
  function start() {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    run(document.querySelector("[data-talk]"), paint, 4.1);
    run(document.querySelector("[data-read]"), paintReader, 2);
  }
  var api = { limb: limb, curl: curl, seam: seam, arm: arm, bone: bone, paint: paint, paintReader: paintReader, start: start, at: function (t) { runs.forEach(function (r) { r(t); }); }, T: T, f: f };
  return api;
});
