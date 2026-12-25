(function (root) {
  var P = Math.PI, sin = Math.sin, cos = Math.cos;
  function mix(a, b, t) { return a + (b - a) * t; }
  function spline(p, n, closed) {
    var o = [], m = p.length, last = closed ? m : m - 1;
    for (var i = 0; i < last; i++) {
      var a = p[closed ? (i + m - 1) % m : Math.max(0, i - 1)], b = p[i], c = p[(i + 1) % m], d = p[closed ? (i + 2) % m : Math.min(m - 1, i + 2)];
      for (var k = 0; k < n; k++) {
        var t = k / n, t2 = t * t, t3 = t2 * t;
        o.push([0, 1].map(function (j) { return .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t2 + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t3); }));
      }
    }
    if (!closed) o.push(p[m - 1]);
    return o;
  }
  function at(line, t) { var x = t * (line.length - 1), i = Math.min(line.length - 2, Math.floor(x)), f = x - i; return [mix(line[i][0], line[i + 1][0], f), mix(line[i][1], line[i + 1][1], f)]; }
  function round(p, times) {
    for (var k = 0; k < times; k++) {
      var o = [];
      for (var i = 0; i < p.length; i++) { var a = p[i], b = p[(i + 1) % p.length]; o.push([mix(a[0], b[0], .25), mix(a[1], b[1], .25)], [mix(a[0], b[0], .75), mix(a[1], b[1], .75)]); }
      p = o;
    }
    return p;
  }
  function lobe(inner, outer, t0, t1, gap, bulge) {
    var a = [], b = [], s = (t1 - t0), i, n = 7;
    for (i = 0; i <= n; i++) {
      var t = t0 + s * (i / n), q = i / n, o = at(outer, t), c = at(inner, t), dx = o[0] - c[0], dy = o[1] - c[1], l = Math.hypot(dx, dy) || 1;
      var out = bulge * sin(P * q);
      b.push([o[0] + dx / l * out, o[1] + dy / l * out]);
      a.push([c[0] + dx / l * gap * 1.1, c[1] + dy / l * gap * 1.1]);
    }
    function side(p, q0) { return p.map(function (v, i) { var w = i / n, m = w < .5 ? 1 : -1, near = Math.max(0, 1 - Math.min(w, 1 - w) * n), u = p[Math.min(n, i + 1)], z = p[Math.max(0, i - 1)], x = u[0] - z[0], y = u[1] - z[1], l = Math.hypot(x, y) || 1; return [v[0] + x / l * m * near * gap * .5, v[1] + y / l * m * near * gap * .5]; }); }
    return round(side(b).concat(side(a).reverse()), 2);
  }
  function wing(edge, cellEdge, cell, cuts, bulge) {
    var outer = spline(edge, 14), inner = spline(cellEdge, 14), lobes = [];
    for (var i = 0; i < cuts.length - 1; i++) lobes.push(lobe(inner, outer, cuts[i], cuts[i + 1], 2.3, bulge));
    lobes.push(spline(cell, 6, true));
    lobes.skin = round([[3, 4], [3, -4]].concat(outer.filter(function (q, i) { return i % 4 === 0; }).reverse()), 1);
    return lobes;
  }
  var FORE = wing(
    [[30, 38], [62, 58], [90, 67], [98, 58], [93, 38], [86, 19], [76, 2], [52, -4], [30, -3]],
    [[20, 21], [38, 32], [53, 38], [58, 36], [58, 28], [54, 20], [46, 12], [32, 6], [18, 3]],
    [[4, 8], [16, 16.500], [34, 27], [50, 34.500], [54.500, 32], [53, 25], [44, 15.500], [28, 8.500], [12, 5]],
    [0, .2, .345, .47, .595, .725, .86, 1], 1.5);
  var HIND = wing(
    [[22, 1], [48, 1], [70, -7], [76, -26], [66, -46], [50, -62], [32, -68], [17, -58], [9, -38]],
    [[16, -5], [30, -6], [41, -10], [44, -18], [41, -27], [34, -34], [25, -37], [15, -32], [8, -20]],
    [[4, -2], [16, -7.500], [30, -9], [39, -13], [40, -20], [35, -28], [26, -32.500], [15, -25], [7, -12]],
    [0, .17, .31, .44, .56, .68, .82, 1], 1.7);

  var PINK = [[[246, 158, 182], [255, 183, 202]], [[238, 132, 163], [250, 160, 185]], [[250, 190, 206], [255, 211, 222]], [[247, 172, 193], [254, 198, 212]], "#fff1f5"];
  var AQUA = [[[128, 208, 210], [161, 226, 226]], [[102, 190, 196], [134, 211, 214]], [[168, 224, 224], [194, 237, 236]], [[148, 213, 215], [178, 230, 230]], "#f0fbfb"];

  function hull(p) {
    p = p.slice().sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; });
    function half(q) { var h = []; q.forEach(function (c) { while (h.length > 1) { var a = h[h.length - 2], b = h[h.length - 1]; if ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) <= 0) h.pop(); else break; } h.push(c); }); h.pop(); return h; }
    return half(p).concat(half(p.reverse()));
  }
  function f(n) { return Math.round(n * 10) / 10; }
  function d(p, open) { return "M" + p.map(function (q) { return f(q[0]) + " " + f(q[1]); }).join("L") + (open ? "" : "Z"); }
  function col(a, b, t) { t = Math.max(0, Math.min(1, t)); return "rgb(" + [0, 1, 2].map(function (i) { return Math.round(mix(a[i], b[i], t)); }).join() + ")"; }

  function pose(v) {
    var F = v.F, U = v.U, R = v.R, S = v.size / 100, A = v.at || [0, 0, 0], E = v.eye || 900, out = [];
    function put(x, y, z) {
      var X = A[0] + (x * R[0] + y * F[0] + z * U[0]) * S, Y = A[1] + (x * R[1] + y * F[1] + z * U[1]) * S, Z = A[2] + (x * R[2] + y * F[2] + z * U[2]) * S, k = E / (E - Z);
      return [X * k, -Y * k, Z, k];
    }
    var bend = v.bend || 0, thin = v.thin || 1;
    [["f", FORE, v.up, 0], ["h", HIND, v.up - (v.lag || 0), -1.2]].forEach(function (w) {
      [1, -1].forEach(function (side) {
        var a = w[2] * P / 180, ca = cos(a), sa = sin(a);
        function lift(q) {
          var r = q[0] / 95, h = (bend * r * r + 9 * r * (1 - r) * 1.2 + 3 * sin((q[1] + 60) / 130 * P) + (v.twist || 0) * q[0] * (q[1] - (w[0] === "f" ? 26 : -30)) / 45) + w[3];
          var x = 2.6 + q[0] * ca - h * sa, z = 1.5 + q[0] * sa + h * ca;
          return put(side * x, q[1], z);
        }
        var n = [0, 1, 2].map(function (i) { return -sa * side * R[i] + ca * U[i]; });
        var mid = lift(w[0] === "f" ? [52, 26] : [38, -28]), view = [-mid[0], mid[1], E - mid[2]], vl = Math.hypot(view[0], view[1], view[2]);
        var top = (n[0] * view[0] + n[1] * view[1] + n[2] * view[2]) / vl;
        var lit = Math.abs(n[1] * .75 + n[2] * .55 - n[0] * .25);
        var shapes = w[1].map(function (l) { return (thin > 1 ? l.filter(function (q, i) { return i % thin === 0; }) : l).map(lift); });
        var paint = v.paint || PINK, face = paint[(w[0] === "f" ? 0 : 1) + (top > 0 ? 0 : 2)];
        out.push({ k: w[0] + (side > 0 ? "r" : "l"), skin: paint[4], sd: d(w[1].skin.map(lift)), z: mid[2] + (w[0] === "f" ? .5 : 0) * (top > 0 ? 1 : -1) * 20, top: top, lit: lit,
          fill: col(face[0], face[1], lit),
          d: shapes.map(function (s) { return d(s); }).join("") });
      });
    });
    var droop = v.droop || 0, dots = [], i, j;
    [[11, 4.4], [6, 4.9], [0, 4.3], [-8, 3.9], [-17, 3.3], [-26, 2.5], [-33, 1.5]].forEach(function (b) {
      var y = b[0], c = put(0, y, y < 0 ? -droop * y * y / 160 : 0), r = b[1] * S * c[3];
      for (j = 0; j < 14; j++) dots.push([c[0] + r * cos(j / 7 * P), c[1] + r * sin(j / 7 * P)]);
    });
    var c = put(0, 17.500, .8), r = 3.7 * S * c[3], head = [];
    for (j = 0; j < 16; j++) head.push([c[0] + r * cos(j / 8 * P), c[1] + r * sin(j / 8 * P)]);
    out.push({ k: "b", z: put(0, 0, 0)[2] + .01, d: d(hull(dots)) + d(head) });
    var feel = [1, -1].map(function (s) { return spline([[s * 1.4, 20], [s * 6, 31], [s * 13, 42], [s * 20.500, 49]], 5).map(function (q, i) { return put(q[0], q[1], 1.5 + i * i * .035); }); });
    var tips = feel.map(function (l) { var e = l[l.length - 1], r = 1.35 * S * e[3], o = []; for (j = 0; j < 10; j++) o.push([e[0] + r * cos(j / 5 * P), e[1] + r * sin(j / 5 * P)]); return d(o); }).join("");
    if (v.legs) {
      var legs = [];
      [[8, 9], [3, 1], [-2, -6]].forEach(function (l) { [1, -1].forEach(function (s) { legs.push([[s * 2.4, l[0], -2], [s * 8 * v.legs, mix(l[0], l[1], .5), 1 - 3 * v.legs], [s * 7 * v.legs, l[1], -4 - 8 * v.legs]].map(function (q) { return put(q[0], q[1], q[2]); })); }); });
      out.push({ k: "a", z: put(0, 0, -9)[2], d: legs.map(function (l) { return d(l, true); }).join(""), w: 1.25 * S * c[3], tips: "" });
    }
    out.push({ k: "a", z: put(0, 34, 2)[2], d: feel.map(function (l) { return d(l, true); }).join(""), w: 1.15 * S * c[3], tips: tips });
    out.sort(function (a, b) { return a.z - b.z; });
    return out;
  }
  function norm(a) { var l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
  function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function frame(fwd, roll) {
    var F = norm(fwd), R = norm(cross(F, [0, 1, 0])), U = cross(R, F), c = cos(roll || 0), s = sin(roll || 0);
    return { F: F, R: [0, 1, 2].map(function (i) { return R[i] * c + U[i] * s; }), U: [0, 1, 2].map(function (i) { return U[i] * c - R[i] * s; }) };
  }
  function tilt(v, e) { var c = cos(e * P / 180), s = sin(e * P / 180); return [v[0], v[1] * c - v[2] * s, v[1] * s + v[2] * c]; }
  function markup(pieces) {
    return pieces.map(function (p) {
      if (p.k === "a") return '<path class="fl-a" fill="none" stroke-width="' + f(p.w * 10) / 10 + '" d="' + p.d + '"/><path class="fl-t" d="' + p.tips + '"/>';
      return (p.sd ? '<path fill="' + p.skin + '" d="' + p.sd + '"/>' : "") + '<path class="fl-' + p.k[0] + '"' + (p.fill ? ' fill="' + p.fill + '"' : "") + ' d="' + p.d + '"/>';
    }).join("");
  }
  function perch(up) {
    var a = -30 * P / 180, g = frame([sin(a), 0, -cos(a)]);
    return pose({ F: tilt(g.F, 62), U: tilt(g.U, 62), R: tilt(g.R, 62), up: up, lag: up * .1, bend: up * .06, twist: .05, size: 222, eye: 1500, at: [12, -6, 0] });
  }
  root.Wings = { perch: perch, PINK: PINK, AQUA: AQUA, pose: pose, frame: frame, tilt: tilt, markup: markup, norm: norm };
})(typeof window === "undefined" ? globalThis : window);
