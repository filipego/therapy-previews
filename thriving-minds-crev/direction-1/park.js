(function (root) {
  var W = root.Wings, P = Math.PI, E = 46 * P / 180, CE = Math.cos(E), SE = Math.sin(E);
  function mix(a, b, t) { return a + (b - a) * t; }
  function soft(x) { x = Math.max(0, Math.min(1, x)); return x * x * x * (x * (x * 6 - 15) + 10); }
  function wrap(t, L) { return ((t % L) + L) % L; }

  var SCENES = {
    wide: { loop: 36, flies: [
      { paint: W.PINK, size: 50, near: 35, beat: 1.75, start: 0, stay: 8.6, seat: { x: 520, y: 478, head: [5, -88] }, to: 1, way: [[623, 266], [493, 215], [475, 103], [682, 78], [868, 292], [283, 272], [309, 116], [419, 208]] },
      { paint: W.AQUA, size: 44, near: 33, beat: 1.95, start: 7.4, stay: 9.2, seat: { x: 1476, y: 462, head: [6, -90] }, to: -1, way: [[1152, 167], [1273, 84], [1456, 290], [1612, 184], [1432, 98], [1123, 108], [1191, 261], [1505, 256]] },
      { paint: W.AQUA, size: 38, near: 30, beat: 2.15, start: 15.2, stay: 8.4, seat: { x: 352, y: 440, k: .92, head: [-6, -88] }, to: -1, way: [[79, 279], [127, 78], [378, 188], [534, 190], [491, 96], [337, 89], [315, 190], [403, 232]] },
      { paint: W.PINK, size: 42, near: 32, beat: 2.05, start: 22.3, stay: 9, seat: { x: 1124, y: 470, head: [-5, -76] }, to: 1, way: [[1404, 216], [1304, 75], [987, 273], [802, 178], [1058, 92], [1322, 84], [1299, 218], [1065, 251]] },
      { paint: W.AQUA, size: 34, near: 28, beat: 2.3, start: 29.5, stay: 8.8, seat: { x: 700, y: 456, k: .94, head: [6, -84] }, to: 1, way: [[769, 190], [497, 198], [520, 93], [974, 159], [913, 290], [509, 290], [502, 187], [597, 230]] }] },
    phone: { loop: 24, flies: [
      { paint: W.PINK, size: 31, near: 20, beat: 2, start: 0, stay: 8.9, seat: { x: 285, y: 357, k: .66, head: [-5, -76] }, to: -1, way: [[231, 219], [228, 95], [171, 120], [308, 226]] },
      { paint: W.AQUA, size: 26, near: 19, beat: 2.25, start: 8, stay: 8.9, seat: { x: 156, y: 356, k: .66, head: [6, -90] }, to: 1, way: [[207, 220], [186, 95], [276, 117], [153, 223]] },
      { paint: W.AQUA, size: 22, near: 17, beat: 2.45, start: 16, stay: 8.9, seat: { x: 70, y: 347, k: .66, head: [6, -84] }, to: 1, way: [[113, 212], [97, 92], [190, 116], [66, 219]] }] }
  };

  function round(pts, n) {
    var m = pts.length, c = pts.map(function (p) { return p.slice(); }), k, i, out = [];
    for (k = 0; k < 60; k++) c = c.map(function (p, i) { var a = c[(i + m - 1) % m], b = c[(i + 1) % m]; return p.map(function (v, j) { return v + pts[i][j] - (a[j] + 4 * v + b[j]) / 6; }); });
    for (i = 0; i < m; i++) for (k = 0; k < n; k++) {
      var t = k / n, a = c[(i + m - 1) % m], b = c[i], d = c[(i + 1) % m], e = c[(i + 2) % m], u = 1 - t;
      out.push([0, 1, 2].map(function (j) { return (u * u * u * a[j] + (3 * t * t * t - 6 * t * t + 4) * b[j] + (-3 * t * t * t + 3 * t * t + 3 * t + 1) * d[j] + t * t * t * e[j]) / 6; }));
    }
    return out;
  }
  function plan(b, LOOP) {
    b.loop = LOOP; b.beats = Math.round(b.beat * LOOP);
    var s = b.seat, k = s.k || 1, S = b.near / 100, q = LOOP < 30 ? .42 : 1, X = s.x + s.head[0] * k, Y = s.y + (s.head[1] - 2) * k - 9.5 * S * CE;
    var top = Y - 40 * q, way = [[X, Y, 0], [X + b.to * 92 * q, Y - 44 * q, 20 * q]].concat(b.way.map(function (p) { return [p[0], p[1], q * (20 + 40 * Math.max(0, Math.min(1, (top - p[1]) / top)))]; }), [[X - b.to * 80 * q, Y - 34 * q, 14 * q]]);
    var line = round(way.map(function (p) { return [p[0], p[2], (p[1] + p[2] * CE) / SE]; }), 40), n = line.length, len = [0], i;
    for (i = 1; i <= n; i++) { var p = line[i % n], q = line[i - 1]; len.push(len[i - 1] + Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2])); }
    var dt = 1 / 60, m = Math.round(LOOP / dt), run = [0];
    function go(t) { if (t < b.stay) return 0; if (t < b.stay + 1.5) return soft((t - b.stay) / 1.5); return t > LOOP - 2.6 ? 1 - soft((t - LOOP + 2.6) / 2.6) : 1; }
    for (i = 1; i <= m; i++) run.push(run[i - 1] + (go((i - 1) * dt) + go(i * dt)) / 2 * dt);
    b.at = function (s) {
      var L = len[n], lo = 0, hi = n; s = ((s % L) + L) % L;
      while (hi - lo > 1) { var c = lo + hi >> 1; if (len[c] <= s) lo = c; else hi = c; }
      var f = (s - len[lo]) / (len[hi] - len[lo]), p = line[lo], q = line[hi % n];
      return [0, 1, 2].map(function (j) { return mix(p[j], q[j], f); });
    };
    b.where = function (t) { var x = t / dt, i = Math.min(m - 1, Math.floor(x)); return mix(run[i], run[i + 1], x - i) / run[m] * len[n]; };
    b.go = go; b.length = len[n]; b.speed = len[n] / run[m];
    return b;
  }
  Object.keys(SCENES).forEach(function (k) { SCENES[k].flies.forEach(function (b) { plan(b, SCENES[k].loop); }); });

  function weight(b, t) {
    var on = t > b.loop - 1 ? t - b.loop : t;
    if (on < -.18) return 0;
    if (on < b.stay) { var x = on + .18; return soft(x / .5) * .8 + .5 * Math.exp(-2.1 * x) * Math.sin(x * 5.2) * soft(x / .3); }
    var y = on - b.stay; return .8 * (1 - soft(y / .55)) - .42 * Math.exp(-1.9 * y) * Math.sin(y * 5) * soft(y / .4);
  }
  function lean(b, time) { return weight(b, wrap(time - b.start, b.loop)); }

  function one(b, time, shift) {
    var LOOP = b.loop, t = wrap(time - b.start, LOOP), s = b.where(t), p = b.at(s), a = b.at(s - 7), z = b.at(s + 7), v = b.go(t), i;
    var F = W.norm([z[0] - a[0], (z[1] - a[1]) * .6, z[2] - a[2]]);
    var c = b.at(s + 34), d = b.at(s + 48), G = W.norm([c[0] - p[0], 0, c[2] - p[2]]), H = W.norm([p[0] - b.at(s - 30)[0], 0, p[2] - b.at(s - 30)[2]]);
    var bank = Math.max(-.34, Math.min(.34, (H[0] * G[2] - H[2] * G[0]) * .62)) * v;
    var sit = t < b.stay ? soft((t + .5) / .9) * (1 - soft((t - b.stay + .5) / .5)) : t > LOOP - .5 ? soft((t - LOOP + .5) / .9) : 0;
    var brake = t > LOOP - 2.4 ? soft((t - LOOP + 2.4) / 1.5) * (1 - soft((t - LOOP + .5) / .5)) : 0;
    var push = t > b.stay - .4 && t < b.stay + 1.6 ? soft((t - b.stay + .4) / .5) * (1 - soft((t - b.stay - .4) / 1.2)) : 0;
    F = W.norm([F[0], F[1] - .08 + .42 * brake + .34 * push, F[2]]);
    var ph = 2 * P * b.beats * time / LOOP, w = 2 * P * time / LOOP, glide = Math.sin(Math.round(LOOP * .19) * w + b.beats) + .5 * Math.sin(Math.round(LOOP * .3) * w + 2), g = 1 - .92 * soft((glide - .55) / .5) * (1 - brake) * (1 - push);
    var size = mix(b.near, b.size, soft(Math.min(s, b.length - s) / (b.length * .3)));
    var fly = mix(17, 25 + 41 * Math.cos(ph), g), calm = 70 - 13 * Math.cos(2 * P * (t - .4) / 3.6);
    var f = W.frame(F, bank), look = function (q) { return W.tilt(q, 46); };
    var x = p[0] + shift[0] * sit, y = p[2] * SE - p[1] * CE + shift[1] * sit - (1 - sit) * 4.5 * g * Math.cos(ph + .9) * size / 60;
    return { x: x, y: y, sit: sit, z: p[2], size: size, F: look(f.F), s: '<g transform="translate(' + x.toFixed(1) + " " + y.toFixed(1) + ')">' + W.markup(W.pose({
      F: look(f.F), U: look(f.U), R: look(f.R), up: mix(fly, calm, sit), lag: mix(11 * Math.sin(ph) * g + 3, 4, sit), bend: mix(9 - 9 * Math.sin(ph) * g, 6, sit), twist: mix(.36 + .1 * Math.sin(ph) * g, .16, sit),
      droop: 1.4, size: size, thin: b.size < 36 ? 3 : 2, eye: 1600, at: [0, 0, p[1] * SE + p[2] * CE - 200], paint: b.paint, legs: Math.max(sit, brake * .9, push * .7) })) + "</g>" };
  }
  function moment(name, time) {
    var bend = [], L = SCENES[name].loop;
    var flies = SCENES[name].flies.map(function (b, n) {
      var s = b.seat, k = s.k || 1, q = lean(b, time), r = sway(s.x, time, L) + b.to * 1.3 * q, dip = 1 - .022 * q, a = r * P / 180, x = s.head[0] * k, y = (s.head[1] - 2) * k;
      bend[n] = [r, dip];
      return one(b, time, [x * Math.cos(a) - y * dip * Math.sin(a) - x, x * Math.sin(a) + y * dip * Math.cos(a) - y]);
    });
    return { flies: flies, bend: bend };
  }
  function sway(x, time, L) { var w = 2 * P * time / L, a = Math.round(L * .13) + Math.round(x * .37) % 4, b = Math.round(L * .25) + Math.round(x * .53) % 4; return (.62 * Math.sin(a * w + x) + .38 * Math.sin(b * w + x * 1.7)) * (.75 + (x * .013) % .5); }

  function draw(svg, time) {
    var o = svg.park || (svg.park = { name: svg.getAttribute("data-park"), air: svg.querySelector(".air"), stems: [].map.call(svg.querySelectorAll(".pl"), function (e) {
      var n = e.getAttribute("transform").match(/-?[\d.]+/g).map(Number), seat = e.getAttribute("data-seat");
      return { e: e, x: n[0], y: n[1], sx: n.length > 2 ? n[2] : 1, sy: n.length > 3 ? n[3] : 1, seat: seat === null ? -1 : +seat };
    }) });
    var m = moment(o.name, time);
    o.stems.forEach(function (p) {
      var b = p.seat < 0 ? [sway(p.x, time, SCENES[o.name].loop), 1] : m.bend[p.seat];
      p.e.setAttribute("transform", "translate(" + p.x + " " + p.y + ") rotate(" + b[0].toFixed(3) + ") scale(" + p.sx + " " + (p.sy * b[1]).toFixed(4) + ")");
    });
    o.air.innerHTML = m.flies.map(function (f) { return f.s; }).join("");
  }
  root.Park = { draw: draw, moment: moment, plan: plan, SCENES: SCENES };
})(typeof window === "undefined" ? globalThis : window);
