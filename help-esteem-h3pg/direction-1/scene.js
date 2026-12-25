(function () {
  "use strict";
  var RAD = Math.PI / 180, TAU = Math.PI * 2;
  function n(v) { return Math.round(v * 10) / 10; }
  function mix(a, b, t) { return a + (b - a) * t; }
  function soft(t) { t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); }
  function frac(v) { return v - Math.floor(v); }
  function turn(x, y, a) { a *= RAD; return [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)]; }
  function curve(p, k) {
    var out = [], i, j, s, a, b, c, d, t, q;
    for (i = 0; i < p.length - 1; i++) {
      a = p[i - 1] || p[i]; b = p[i]; c = p[i + 1]; d = p[i + 2] || c;
      for (s = 0; s < k; s++) {
        t = s / k; q = [];
        for (j = 0; j < b.length; j++) q.push(0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t));
        out.push(q);
      }
    }
    out.push(p[p.length - 1]);
    return out;
  }
  function poly(p) { var s = "M", i; for (i = 0; i < p.length; i++) s += (i ? "L" : "") + n(p[i][0]) + " " + n(p[i][1]); return s; }
  function shape(p) { 
    var m = p.length, o = [], i, k, t, a, b, c, d, f;
    for (i = 0; i < m; i++) {
      a = p[(i + m - 1) % m]; b = p[i]; c = p[(i + 1) % m]; d = p[(i + 2) % m];
      f = function (j) { return 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t); };
      for (k = 0; k < 6; k++) { t = k / 6; o.push([f(0), f(1)]); }
    }
    return poly(o) + "Z";
  }
  function limb(p, open) {
    var s = curve(p, 6), l = [], r = [], i, k, a, b, dx, dy, h, w, e, end = [], beg = [];
    for (i = 0; i < s.length; i++) {
      a = s[i ? i - 1 : 0]; b = s[i < s.length - 1 ? i + 1 : i]; dx = b[0] - a[0]; dy = b[1] - a[1]; h = Math.sqrt(dx * dx + dy * dy) || 1; w = s[i][2] / 2;
      l.push([s[i][0] - dy / h * w, s[i][1] + dx / h * w]); r.push([s[i][0] + dy / h * w, s[i][1] - dx / h * w]);
    }
    function cap(c, from, w, to) { var a0 = Math.atan2(from[1] - c[1], from[0] - c[0]); for (k = 1; k < 6; k++) to.push([c[0] + Math.cos(a0 - Math.PI * k / 6) * w, c[1] + Math.sin(a0 - Math.PI * k / 6) * w]); }
    e = s[s.length - 1];
    if (!open) cap(e, l[l.length - 1], e[2] / 2, end);
    cap(s[0], r[0], s[0][2] / 2, beg);
    return { d: poly(l.concat(end, r.slice().reverse(), beg)) + "Z", edge: poly(l) + poly(r.slice(1)), back: poly(l), l: l, r: r };
  }
  function joint(a, b, l1, l2, side) {
    var dx = b[0] - a[0], dy = b[1] - a[1], d = Math.sqrt(dx * dx + dy * dy), m = Math.min(d, l1 + l2 - 0.05), t = (l1 * l1 - l2 * l2 + m * m) / (2 * m), h = Math.sqrt(Math.max(0, l1 * l1 - t * t));
    t *= d / m;
    return [a[0] + dx / d * t + dy / d * h * side, a[1] + dy / d * t - dx / d * h * side];
  }
  function stepper(o) {
    function down(p) {
      var x = o.at - o.len * p, a = p < o.flat ? o.land * (1 - soft(p / o.flat)) : p > o.lift ? o.push * Math.pow((p - o.lift) / (o.duty - o.lift), 1.6) : 0, q;
      if (a < 0) { q = turn(o.heel, -o.high, a); return [x - o.heel + q[0], q[1], a]; }
      q = turn(-o.toe, -o.high, a); return [x + o.toe + q[0], q[1], a];
    }
    var A = down(o.duty), B = down(0), e = 1e-3, va = (A[0] - down(o.duty - e)[0]) / e * (1 - o.duty), vb = (down(e)[0] - B[0]) / e * (1 - o.duty);
    return function (p) {
      p = frac(p);
      if (p <= o.duty) return down(p);
      var s = (p - o.duty) / (1 - o.duty), s2 = s * s, s3 = s2 * s, k = curve([[A[2]], [A[2] + 7], [A[2] * 0.55], [-4], [o.land]], 8);
      var i = Math.min(31, Math.floor(s * 32)), f = s * 32 - i;
      return [(2 * s3 - 3 * s2 + 1) * A[0] + (s3 - 2 * s2 + s) * va + (3 * s2 - 2 * s3) * B[0] + (s3 - s2) * vb, mix(A[1], B[1], soft(s)) - o.rise * Math.sin(Math.PI * s), mix(k[i][0], k[i + 1][0], f)];
    };
  }
  function D(d, fill) { return ["d", d, 'fill="' + fill + '"']; }
  function E(d, c, w) { return ["d", d, 'fill="none" stroke="' + c + '" stroke-width="' + (w || 1.7) + '" stroke-linecap="round" stroke-linejoin="round"']; }
  function T(t, s) { return ["t", t, s]; }
  function put(x, y, a) { return "translate(" + n(x) + " " + n(y) + ")" + (a ? " rotate(" + n(a) + ")" : ""); }
  function fill(d, c, more) { return '<path d="' + d + '" fill="' + c + '"' + (more || "") + "/>"; }
  function line(d, c, w) { return '<path d="' + d + '" fill="none" stroke="' + c + '" stroke-width="' + w + '" stroke-linecap="round" stroke-linejoin="round"/>'; }

  var FACE = shape([[3, -48], [13, -43.5], [17.6, -36], [18.6, -31.5], [17.3, -28], [20.4, -23.6], [23, -20.4], [19.3, -18], [19.7, -15.2], [18.4, -13.2], [19, -10.8], [17.4, -8.4], [17.6, -5], [14, -1.8], [6, -3.4], [-3, -9], [-11, -13], [-17, -25], [-14, -39], [-6, -46.5]]);
  function head(o) {
    var x = 13.3, y = -26.5;
    return fill("M-10-15L-11 5L10 5L9-5Z", o.shade) + (o.back || "") + fill(FACE, o.skin)
      + '<ellipse cx="9.5" cy="-17.5" rx="4.6" ry="3" fill="' + o.glow + '" opacity=".38"/>' + (o.beard || "")
      + '<ellipse cx="' + x + '" cy="' + y + '" rx="2.9" ry="2.6" fill="#fffaf5"/><ellipse cx="' + n(x + o.look[0]) + '" cy="' + n(y + o.look[1]) + '" rx="1.9" ry="2.2" fill="#2b2322"/>'
      + line("M" + (x - 3) + " " + (y - 0.9) + "q2.700-3 5.800-.3", "#4a3a35", 1) + line("M" + n(x - 4.6) + " " + n(y - 6.6) + "q4.200-3 8.200-.4", o.brow, 1.5)
      + line("M18.200-13.200q-3.200 2-6.200.2", o.lip || "#a8594b", 1.7)
      + (o.ear ? '<ellipse cx="-2.5" cy="-23" rx="4" ry="5.6" fill="' + o.skin + '"/>' + line("M-3.800-25.500q3 .2 2.300 4.800", o.shade, 1.3) : "") + o.front;
  }
  function shoe(c, sole) { return fill("M-9.500-5L7-5C9 0 15 2.500 22 4.500C27 6 28.500 8 28.500 11.500L-10.500 11.500C-12 6-11 0-9.500-5Z", c) + fill("M-11 10.500H29V12.500Q29 14 27.500 14H-9.500Q-11 14-11 12.500Z", sole); }
  function fist(skin, dark) {
    return fill("M-3-5.500C2-7 8-7 12-5.500C15-4.500 15.500-1 15 2C14.500 6 11 8 6.500 7.600C1 7-2 6-4 5Z", skin) + line("M8.500 7.200Q9.500 3.500 8-.4M11.800 5.900Q12.800 3 11.200-.9M5.200 7.300Q6 4 5 .2", dark, 1)
      + fill("M1-5.800C5-8.800 10-8 12.300-5.600C13-4.200 11.500-3 9.800-3.400C6.500-4.200 4-3.500 2-3Z", skin) + line("M2.500-3Q6-4.400 9.800-3.300", dark, 1);
  }
  function keysHand(skin, dark) {
    return fill("M-4-6C2-7.500 8-6.500 12.500-3.500C15.500-1.500 17.500 1.500 17.500 3.600C17.300 5 15.600 5 14.800 3.900C14.500 5.400 12.700 5.600 11.800 4.300C11.300 5.700 9.500 5.800 8.600 4.500C6 5.600 0 5.500-4 5Z", skin) + line("M14.600 3.700Q13.500 1 11.500-.8M11.600 4.200Q10.600 1.500 8.800-.2", dark, 1) + fill("M2 1C4.500 2 7 4 7.200 5.800C6 7 3.500 6 1.500 4.600Z", skin);
  }
  function arm(s, up, fore, w) {
    var e = [s[0] + 58 * Math.sin(up * RAD), s[1] + 58 * Math.cos(up * RAD)], h = [e[0] + 47 * Math.sin(fore * RAD), e[1] + 47 * Math.cos(fore * RAD)];
    var b = Math.min(4, Math.max(0, (fore - up) / 14)); 
    var g = limb([[s[0], s[1], w], [mix(s[0], e[0], 0.55) - b * 0.7, mix(s[1], e[1], 0.55), w * 0.92], [e[0] - b * 0.25, e[1] + b * 0.4, w * 0.88], [mix(e[0], h[0], 0.5), mix(e[1], h[1], 0.5) + b * 0.3, w * 0.8], [h[0], h[1], w * 0.7]]);
    var c = Math.cos(fore * RAD), q = Math.sin(fore * RAD), r = w * 0.35, m = [h[0] - q * 3, h[1] - c * 3];
    g.hand = h; g.cuff = "M" + n(m[0] - c * r) + " " + n(m[1] + q * r) + "L" + n(m[0] + c * r) + " " + n(m[1] - q * r);
    return g;
  }

  var STRIDE = 168, foot = stepper({ len: STRIDE, at: 41, duty: 0.62, flat: 0.09, lift: 0.33, land: -17, push: 40, heel: 10.5, toe: 28.5, high: 14, rise: 5 });
  function leg(p, hip, w) {
    var f = foot(p), k = joint(hip, f, 70, 65.4, 1), g = limb([[hip[0], hip[1], w], [mix(hip[0], k[0], 0.6), mix(hip[1], k[1], 0.6), w * 0.86], [k[0], k[1], w * 0.76], [mix(k[0], f[0], 0.42), mix(k[1], f[1], 0.42), w * 0.68], [f[0], f[1] - 2, w * 0.57]], true);
    g.foot = put(f[0], f[1], f[2]); g.f = f; return g;
  }
  function bob(p) { return 1.7 * Math.cos(2 * TAU * (p - 0.06)); }
  function swing(p) { return Math.cos(TAU * p); }

  var MAN = (function () {
    var skin = "#f6d3bb", shade = "#e2b093", hair = "#c9c8c4";
    return {
      far: shoe("#5e6d74", "#46535a"), near: shoe("#6f8087", "#525f66"), handF: fist("#efc8ae", "#d3a285"), handN: fist(skin, shade),
      body: fill(shape([[-13, -250], [-23, -238], [-27, -212], [-24, -176], [-23, -138], [0, -133], [24, -137], [26, -172], [25, -210], [18, -238], [9, -248]]), "#8fb4c4") + line("M9-247Q23-226 23.500-200T22-140", "#739bac", 1.8) + line("M-22-143Q0-138 23-142", "#739bac", 1.8),
      head: head({
        skin: skin, shade: shade, glow: "#e79c86", look: [0.7, 0.9], lip: "#b4685a", brow: "#a3a29d", ear: true,
        back: fill("M-6-52C-18-49-22-34-19-22C-18-15-14-11-10-11L0-22L4-40Z", hair),
        front: fill("M17-41.500C12-52-4-55-13-46C-19-39-20-26-16-16C-12-12-8-15-6.500-19C-6-25-4-28.500 1.500-29C4.500-32 5.500-36 7.500-39.500C11-41.500 14-41 17-41.500Z", hair) + line("M-12-41Q-2-48 10-44", "#aeaeaa", 1.4),
        beard: fill("M-1-20C3-14 8-14.500 12.500-17C15.500-18.500 18-18.300 19.600-17.200C20.200-15.500 19.500-14.300 18.200-13.300C19-10 18.500-6 17-3.500C14 .5 6-.8 0-6C-3-9-3-15-1-20Z", hair)
      }),
      collar: fill(shape([[-14, -254], [-16, -246], [-2, -241], [12, -244], [9.5, -251], [-2, -248]]), "#739bac")
    };
  })();
  function man(p) {
    var b = bob(p), hip = -146 + b, f = leg(p, [2, hip], 27), k = leg(p + 0.5, [-1, hip], 30), s = swing(p);
    var a = arm([-5, -231 + b], -6 - 27 * s, 13 - 33 * s, 17), h = arm([-4, -234 + b], 1 + 4 * s, 56 + 4 * s, 22), up = put(0, b);
    return { hand: [h.hand[0] + 9, h.hand[1] + 2], parts: [
      T(put(a.hand[0], a.hand[1], 90 - (13 - 33 * s)), MAN.handF), D(a.d, "#7fa6b7"),
      T(f.foot, MAN.far), D(f.d, "#b8a88f"), T(k.foot, MAN.near), D(k.d, "#cdbfa9"), E(k.back, "#b8a88f", 1.5),
      T(up, MAN.body), T(put(-1, -249 + b, 13 + 0.9 * Math.cos(2 * TAU * p)), MAN.head), T(up, MAN.collar),
      T(put(h.hand[0] + 1, h.hand[1] + 1, -14 - 4 * s), MAN.handN), D(h.d, "#9cbecd"), E(h.edge + h.cuff, "#739bac")] };
  }

  var LADY = (function () {
    var skin = "#e0ab8a", shade = "#cd9573", hair = "#50342a", wool = "#89b19b";
    return {
      far: shoe("#96694d", "#6f4c39"), near: shoe("#7a5847", "#5a4034"), handF: fist("#d9a381", "#bd8462"), handN: fist(skin, "#c48b69"),
      body: fill(shape([[-12, -249], [-21, -238], [-24, -214], [-19, -182], [-22, -150], [-21, -134], [0, -130], [22, -134], [20, -160], [19, -184], [23, -210], [17, -236], [9, -247]]), "#a8cbb7") + line("M-20.500-139Q0-135 21-139", wool, 1.8),
      pony: limb([[0, 0, 11], [-14, 2, 14], [-20, 20, 14], [-16, 40, 10], [-19, 50, 3]]).d,
      head: head({
        skin: skin, shade: shade, glow: "#d9785f", look: [0.8, 0.3], brow: hair, ear: true,
        back: fill("M-6-52C-18-49-21-34-18-24C-16-17-10-14-6-16L0-22L4-40Z", hair),
        front: fill("M17-40.500C13-52-4-55-13-46C-19-39-19-28-14-20C-10-17-7-19-6-22C-5-27-2-29 1-29C5-32 8-36 9.500-40C12-41 14.500-40.500 17-40.500Z", hair) + '<circle cx="-17" cy="-39" r="4" fill="#e3ad82"/>'
      }),
      collar: fill(shape([[-13, -252], [-14, -245], [-2, -240], [11, -243], [9, -250], [-2, -247]]), wool),
      bag: line("M-8 25Q-7 1 0 .5T9 25", "#c98f63", 3) + fill("M-22 24H24L27 76Q27 80 23 80H-21Q-25 80-25 76Z", "#e8b98f") + line("M-21 31H23.500", "#d49e70", 1.8)
    };
  })();
  function lady(p) {
    var b = bob(p), hip = -146 + b, f = leg(p, [1, hip], 29), k = leg(p + 0.5, [1, hip], 26), s = swing(p);
    var a = arm([1, -231 + b], -3 + 25 * swing(p + 0.5), 19 + 31 * swing(p + 0.5), 16), h = arm([-3, -233 + b], -6 + 4 * s, 1 + 5 * s, 21), up = put(0, b);
    return { parts: [
      T(put(a.hand[0], a.hand[1], 90 - (19 + 31 * swing(p + 0.5))), LADY.handF), D(a.d, "#96bda7"),
      T(k.foot, LADY.near), D(k.d, "#5b7f91"), T(f.foot, LADY.far), D(f.d, "#6f93a5"),
      T(put(0, b), LADY.body), T(put(-16, -288 + b, 5 * Math.sin(2 * TAU * p - 0.7)), fill(LADY.pony, "#50342a")), T(put(-1, -248 + b, 2 + 0.8 * Math.cos(2 * TAU * p)), LADY.head), T(up, LADY.collar),
      T(put(h.hand[0], h.hand[1] + 8, 2.6 * Math.sin(TAU * p - 0.6)), LADY.bag),
      T(put(h.hand[0], h.hand[1] + 3, 88 - 3 * s), LADY.handN), D(h.d, "#b5d4c2"), E(h.edge + h.cuff, "#89b19b")] };
  }

  var TROT = 100, paw = stepper({ len: TROT, at: 32, duty: 0.66, flat: 0.05, lift: 0.46, land: -8, push: 34, heel: 5, toe: 9, high: 7, rise: 7 });
  var DOG = (function () {
    var c = "#e8bd8c", d = "#cf9f6c";
    return {
      tail: fill(limb([[0, 0, 11], [-18, -14, 12], [-28, -32, 8], [-26, -44, 3]]).d, c),
      body: fill(shape([[-46, -78], [-34, -86], [0, -84], [30, -88], [46, -84], [50, -66], [42, -50], [20, -44], [-6, -47], [-30, -46], [-48, -56]]), c) + fill(shape([[24, -86], [38, -110], [54, -112], [58, -92], [50, -70], [38, -64]]), c),
      chest: fill(shape([[48, -54], [50, -66], [46, -78], [40, -62]]), "#f3d5b0", ' opacity=".8"'),
      head: fill(shape([[-10, -18], [2, -28], [15, -25], [24, -15], [40, -9], [42, -1], [32, 5], [16, 5], [2, 3], [-8, -6]]), c) + fill("M-4-25C-12-24-16-10-12 2C-9 8-1 6 1-2C3-10 4-20-4-25Z", d)
        + '<ellipse cx="40.5" cy="-6.5" rx="3.6" ry="3" fill="#54433a"/><circle cx="19" cy="-13.5" r="2.3" fill="#3b2f2a"/>' + line("M38 .5Q30 3 24 0", "#a87a4f", 1.6),
      ring: line("M35-93Q46-83 58-90", "#5f8ea2", 5),
      pawN: fill("M-7-3Q-4-6 1-4.500Q10-2 10 7H-7.500Q-8.500 1-7-3Z", c), pawF: fill("M-7-3Q-4-6 1-4.500Q10-2 10 7H-7.500Q-8.500 1-7-3Z", d)
    };
  })();
  function front(p, x, b, far) {
    var f = paw(p), s = [x + (far ? 2 + 0.2 * f[0] : 8 + 0.3 * f[0]), -62 + b], e = [x + f[0], f[1] - 2], k = joint(s, e, 36, 20, 1), g = limb([[s[0], s[1], 19], [mix(s[0], k[0], 0.6), mix(s[1], k[1], 0.6), 13], [k[0], k[1], 10.5], [e[0], e[1], 9]], true);
    g.foot = put(x + f[0], f[1], f[2]); g.f = [x + f[0], f[1], f[2]]; return g;
  }
  function hind(p, x, b) {
    var f = paw(p), s = [x + 8 + 0.3 * f[0], -64 + b], q = turn(0, -20, f[2] * 0.75 - 13 - 0.3 * f[0]), h = [x + f[0] + q[0], f[1] - 1 + q[1]], k = joint(s, h, 24, 23, 1);
    var g = limb([[s[0], s[1], 26], [k[0] - 1, k[1], 18], [h[0], h[1], 10], [x + f[0], f[1] - 1, 8.5]], true);
    g.foot = put(x + f[0], f[1], f[2]); g.f = [x + f[0], f[1], f[2]]; return g;
  }
  function dog(p, t) {
    var b = 0.9 * Math.cos(2 * TAU * p), up = put(0, b), hn = hind(p, -46, b), fn = front(p + 0.75, 28, b), hf = hind(p + 0.5, -40, b), ff = front(p + 0.25, 33, b, true);
    return { ring: [40, -89 + b], parts: [
      D(hf.d, "#cf9f6c"), T(hf.foot, DOG.pawF), D(ff.d, "#cf9f6c"), T(ff.foot, DOG.pawF),
      T(put(-44, -74 + b, 7 * Math.sin(t * 5.2)), DOG.tail), T(up, DOG.body),
      D(hn.d, "#e8bd8c"), T(hn.foot, DOG.pawN), D(fn.d, "#e8bd8c"), T(fn.foot, DOG.pawN),
      T(up, DOG.chest), T(put(48, -104 + b, 2.2 * Math.sin(TAU * p + 1)), DOG.head), T(up, DOG.ring)] };
  }
  var AHEAD = 277;
  function pair(dist, t) {
    var m = man(frac(dist / STRIDE + 0.02)), g = dog(frac(dist / TROT + 0.1), t), a = m.hand, e = [g.ring[0] + AHEAD, g.ring[1]], sag = 30 + 3 * Math.sin(TAU * dist / STRIDE);
    return g.parts.map(function (q) { return q[0] === "t" ? ["t", "translate(" + AHEAD + " 0) " + q[1], q[2]] : ["d", q[1], q[2] + ' transform="translate(' + AHEAD + ' 0)"']; })
      .concat([E("M" + n(a[0]) + " " + n(a[1]) + "Q" + n((a[0] + e[0]) / 2 - 10) + " " + n((a[1] + e[1]) / 2 + sag) + " " + n(e[0]) + " " + n(e[1]), "#5f8ea2", 4.6)], m.parts);
  }

  var HOME = (function () {
    var hair = "#3a2b28", wood = "#7ea3b4", wool = "#f3e6cf", seam = "#d6c2a0", skin = "#b98262";
    function dots(a) { return a.map(function (c) { return '<circle cx="' + c[0] + '" cy="' + c[1] + '" r="' + c[2] + '" fill="' + hair + '"/>'; }).join(""); }
    var far = limb([[0, -86, 25], [36, -88, 24], [70, -86, 20]]).d, shinF = limb([[70, -86, 20], [75, -52, 17.5], [73, -16, 15]], true).d, thigh = limb([[-2, -86, 29], [32, -87, 27], [68, -85, 22]]).d, shin = limb([[68, -85, 21], [69, -50, 18.5], [63, -16, 16]], true).d;
    return {
      seat: line("M-25-70L-40-168", wood, 6) + line("M-22-66L-26-2M36-66L38-2", wood, 6) + fill(shinF, "#3b4447") + '<g transform="translate(73 -13)">' + shoe("#7d5a45", "#5d4233") + "</g>" + fill(far, "#3b4447"),
      lap: fill(shin, "#4b5558") + '<g transform="translate(63 -13)">' + shoe("#96694d", "#6f4c39") + "</g>" + fill(thigh, "#4b5558") + fill("M-30-74H42Q45-74 45-71V-69Q45-66 42-66H-30Q-33-66-33-69V-71Q-33-74-30-74Z", wood)
        + fill("M74.500-105.500L101.500-135.500Q103-137 104.600-135.600L105.200-135Q106.600-133.500 105.300-132L78.500-102Z", "#8d9ca1") + line("M76-107.500L101.500-135.700", "#e6f6fb", 2.2) + fill("M35-104.500H77Q79-104.500 79-102.600T77-100.500H35Q33-100.500 33-102.500T35-104.500Z", "#a9b6ba"),
      body: fill(shape([[-13, -187], [-26, -176], [-33, -150], [-31, -118], [-28, -90], [-22, -75], [6, -76], [20, -84], [18, -104], [17, -130], [18, -156], [9, -181]]), wool) + line("M10-178Q17-158 14-132T17-86", seam, 1.8),
      head: head({
        skin: skin, shade: "#9c6a4d", glow: "#cf7f63", look: [0.8, 0.9], brow: hair,
        back: dots([[-15, -34, 10], [-19, -23, 9.5], [-17, -12, 8.5], [-9, -42, 10.5], [1, -48, 10.5], [11, -47, 8.5], [-22, -30, 7], [-22, -16, 6.5], [-8, -52, 7], [4, -55, 6.5], [-12, -3.5, 6.5]]),
        front: fill("M-14-42C-4-52 10-51 16-42C15-38 11-37.500 8-38.500C5-34 2-34 .5-31C1-27-1-25-3-20C-6-14-12-10-16-14C-21-24-20-36-14-42Z", hair) + dots([[14.5, -43.5, 4.6], [8.5, -41, 5], [1.5, -34.5, 4.5], [-1.5, -27.5, 4.2], [-4, -20, 4.5]])
      }),
      collar: fill(shape([[-14, -190], [-15, -183], [-3, -179], [10, -181], [8, -187], [-2, -185]]), wool) + line("M-13.500-184Q-3-179 9-182", seam, 1.6),
      handF: keysHand("#ad7857", "#8f5f43"), handN: keysHand(skin, "#9c6a4d")
    };
  })();
  function home(t) {
    var u = t % 9.2, on = soft(u / 0.35) * (1 - soft((u - 2.9) / 0.4)) + soft((u - 5.6) / 0.35) * (1 - soft((u - 8.3) / 0.4));
    var a = on * Math.pow(Math.max(0, Math.sin(t * 15.2)), 1.4), c = on * Math.pow(Math.max(0, Math.sin(t * 13.1 + 2.2)), 1.4), g = u - 3.5, nod = g > 0 && g < 1.5 ? Math.pow(Math.sin(Math.PI * g / 0.75), 2) * (g < 0.75 ? 4.6 : 3.2) : 0;
    var w = [32, -109 - 2.6 * a], v = [44, -110 - 2.6 * c], drift = 2 * on * Math.sin(t * 1.7);
    var near = limb([[-8, -170, 21], [-15, -141, 18.5], [-14, -117, 17.5], [4, -109 - 0.7 * a, 16.5], [w[0] + drift, w[1], 14]]), far = limb([[8, -140, 15], [12, -116, 15], [v[0] - drift, v[1], 13]]);
    return [T("", HOME.seat), D(far.d, "#d6c2a0"), T("", HOME.lap), T(put(49 - drift, v[1] + 1, 11 * c), HOME.handF), T("", HOME.body), T(put(-3, -187, 23 + nod), HOME.head), T("", HOME.collar),
      T(put(37 + drift, w[1] + 1, 12 * a), HOME.handN), D(near.d, "#f8edda"), E(near.edge + "M" + n(w[0] + drift) + " " + n(w[1] - 6.5) + "V" + n(w[1] + 6.5), "#d6c2a0")];
  }

  function draw(parts) { return parts.map(function (q) { return q[0] === "d" ? '<path d="' + q[1] + '" ' + q[2] + "/>" : "<g" + (q[1] ? ' transform="' + q[1] + '"' : "") + ">" + q[2] + "</g>"; }).join(""); }
  var SIZE = { pair: 0.365, lady: 0.348 }, LANE = { pair: 419, lady: 399 }, START = { pair: 470, lady: 1470 };

  var still = matchMedia("(prefers-reduced-motion: reduce)");
  [].forEach.call(document.querySelectorAll(".scene"), function (box) {
    var svg = box.querySelector("svg"), river = svg.querySelector(".drift"), who = {}, menu = box.closest(".menu"), seen = false, raf = 0, last = 0, run = 0, go = null;
    ["pair", "lady", "home"].forEach(function (k) { var g = svg.querySelector(".w-" + k); who[k] = { g: g, kids: [].slice.call(g.children), was: [] }; });
    function show(k, parts) {
      var w = who[k];
      parts.forEach(function (q, i) { if (w.was[i] !== q[1]) { w.was[i] = q[1]; w.kids[i].setAttribute(q[0] === "d" ? "d" : "transform", q[1]); } });
    }
    function plan() {
      var a = box.getBoundingClientRect(), b = svg.getBoundingClientRect(), old = go;
      if (!b.width) return;
      var k = 1733 / b.width, x0 = (a.left - b.left) * k, x1 = x0 + a.width * k, wide = x0 < 400;
      go = { from: x0 - 146, to: x1 + 40, v: 40, lfrom: x1 + 38, lto: x0 - 38, lv: 43 };
      go.time = (go.to - go.from) / go.v; go.ltime = (go.lfrom - go.lto) / go.lv; go.all = go.time + 0.2;
      go.gap = wide ? (go.lfrom - 690) / go.lv - (690 - go.from) / go.v : go.ltime - 2 - go.all;
      if (!old) run = wide ? (130 - go.from) / go.v : (1112 - go.from) / go.v;
      else if (old.all !== go.all) run = run / old.all * go.all;
    }
    function pose(t) {
      var a = t % go.all, b = (((t + go.gap) % go.all) + go.all) % go.all, x = go.from + go.v * Math.min(a, go.time), y = go.lfrom - go.lv * Math.min(b, go.ltime);
      who.pair.g.setAttribute("transform", "translate(" + x.toFixed(2) + " " + LANE.pair + ") scale(" + SIZE.pair + ")");
      who.lady.g.setAttribute("transform", "translate(" + y.toFixed(2) + " " + LANE.lady + ") scale(-" + SIZE.lady + " " + SIZE.lady + ")");
      river.setAttribute("transform", "translate(" + (-(t * 5) % 1760).toFixed(2) + " 0)");
      show("pair", pair((x - START.pair) / SIZE.pair + 100 * STRIDE * TROT, t)); show("lady", lady(frac((START.lady - y) / SIZE.lady / STRIDE + 0.02)).parts); show("home", home(t));
    }
    function awake() { return seen && go && !still.matches && (!menu || menu.hasAttribute("data-open")); }
    function frame(now) {
      raf = 0;
      if (!awake()) return;
      raf = requestAnimationFrame(frame);
      run += last ? Math.min(0.05, (now - last) / 1000) : 0; last = now;
      pose(run);
    }
    function wake() { if (!raf && awake()) { last = 0; raf = requestAnimationFrame(frame); } }
    function place() { plan(); if (go && !still.matches) pose(run); wake(); }
    place();
    new ResizeObserver(place).observe(box);
    new IntersectionObserver(function (e) { seen = e[e.length - 1].isIntersecting; wake(); }, { rootMargin: "120px" }).observe(box);
    if (menu) new MutationObserver(wake).observe(menu, { attributes: true, attributeFilter: ["data-open"] });
    still.addEventListener("change", place);
  });
})();
