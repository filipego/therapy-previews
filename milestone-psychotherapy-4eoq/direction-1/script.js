(function () {
  var root = document.documentElement;
  var still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var $ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  new IntersectionObserver(function (e) {
    root.classList.toggle("is-stuck", !e[0].isIntersecting && e[0].boundingClientRect.top < 0);
  }).observe(document.querySelector(".top-mark"));
  var last = window.scrollY, sliding = null;
  window.addEventListener("scroll", function () {
    var y = Math.max(0, window.scrollY);
    if (sliding) { last = y; return; }
    if (Math.abs(y - last) < 6) return;
    root.classList.toggle("is-down", y > last && y > 120);
    last = y;
  }, { passive: true });
  var btn = document.querySelector(".menu-btn");
  var word = document.querySelector(".menu-word");
  var menu = document.getElementById("menu");
  var main = document.querySelector("main");
  var foot = document.querySelector("footer");
  function setMenu(open) {
    root.classList.toggle("menu-open", open);
    btn.setAttribute("aria-expanded", open);
    word.textContent = open ? "Close" : "Menu";
    menu.inert = !open;
    main.inert = foot.inert = open;
    if (open) note.hidden = true;
  }
  btn.addEventListener("click", function () { setMenu(!root.classList.contains("menu-open")); });
  menu.addEventListener("click", function (e) { if (e.target.closest("a")) setMenu(false); });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && root.classList.contains("menu-open")) { setMenu(false); btn.focus(); }
  });
  matchMedia("(min-width:821px)").addEventListener("change", function (m) {
    if (m.matches && root.classList.contains("menu-open")) setMenu(false);
  });
  var note = document.getElementById("lang-note");
  var lang = document.querySelector(".lang");
  lang.addEventListener("click", function (e) {
    var b = e.target.closest("button");
    if (!b) return;
    $("button", lang).forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
    note.hidden = b.getAttribute("lang") !== "es";
  });
  var buttons = $(".choices button"), svcs = $(".svc"), phone = matchMedia("(max-width:640px)");
  function choose(id) {
    buttons.forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("aria-controls") === id); });
    svcs.forEach(function (s) { s.classList.toggle("is-on", s.id === id); });
  }
  function layout() {
    var on = document.querySelector(".svc.is-on");
    svcs.forEach(function (s) { s.open = !phone.matches || s === on; });
  }
  buttons.forEach(function (b) { b.addEventListener("click", function () { choose(b.getAttribute("aria-controls")); }); });
  svcs.forEach(function (s) {
    s.querySelector("summary").addEventListener("click", function (e) {
      if (!phone.matches) { if (!s.open) choose(s.id); return; }
      e.preventDefault();
      if (sliding) sliding();
      var old = svcs.filter(function (o) { return o.open; })[0];
      if (old !== s) choose(s.id);
      slide(old === s ? null : s, old, this);
    });
  });
  function slide(open, shut, name) {
    var was = name.getBoundingClientRect().top, to = open ? Math.max(was, 96) : was;
    var a = open && open.querySelector(".svc-in"), z = shut && shut.querySelector(".svc-in");
    root.style.overflowAnchor = "none";
    var from = z ? z.offsetHeight : 0;
    if (open) open.open = true;
    if (shut) shut.classList.add("shutting");
    var full = a ? a.offsetHeight : 0, begin = 0, frame = 0;
    [a, z].forEach(function (el) { if (el) el.style.overflow = "hidden"; });
    function put(k) {
      if (a) a.style.height = full * k + "px";
      if (z) z.style.height = from * (1 - k) + "px";
      if (open) scrollBy({ top: name.getBoundingClientRect().top - (was + (to - was) * k), behavior: "instant" });
    }
    function end() {
      cancelAnimationFrame(frame);
      put(1);
      if (shut) { shut.open = false; shut.classList.remove("shutting"); }
      [a, z].forEach(function (el) { if (el) el.style.height = el.style.overflow = ""; });
      if (open) scrollBy({ top: name.getBoundingClientRect().top - to, behavior: "instant" });
      last = Math.max(0, window.scrollY);
      sliding = null;
    }
    if (still) { end(); return; }
    sliding = end;
    put(0);
    frame = requestAnimationFrame(function step(t) {
      begin = begin || t;
      var p = Math.min(1, (t - begin) / 480);
      if (p === 1) { end(); return; }
      put(p < .5 ? 4 * p * p * p : 1 - Math.pow(2 - 2 * p, 3) / 2);
      frame = requestAnimationFrame(step);
    });
  }
  $('a[href="#svc0"]').forEach(function (a) {
    a.addEventListener("click", function () { choose("svc0"); if (phone.matches) document.getElementById("svc0").open = true; });
  });
  phone.addEventListener("change", layout);
  layout();
  $(".choices button").forEach(function (el, i) { el.style.setProperty("--n", i % 6 + (i > 5 ? 1.5 : 0)); });
  $(".logos li").forEach(function (el, i) { el.style.setProperty("--n", i); });
  $(".rise").forEach(function (g) { Array.prototype.forEach.call(g.children, function (el, i) { el.style.setProperty("--n", i); }); });
  var both = ".climb, .stairs, .logos, .rain, .hours, .pond-scene";
  function arrivals(els) {
    var asked = false, rest = null;
    function look(stopped) {
      asked = false;
      var high = innerHeight, ready = els.filter(function (el) {
        if (el.classList.contains("in")) return false;
        var box = el.getBoundingClientRect(), seen = Math.min(high, box.bottom) - Math.max(0, box.top);
        if (!box.height || seen <= 0) return false;
        var part = seen / Math.min(box.height, high * 0.8);
        if (stopped) return part > (innerWidth > 640 ? 0.25 : 0.12);
        if (part < (el.matches(both) ? 0.58 : 0.25)) return false;
        return el.classList.contains("from-top") ? box.bottom > high * 0.26 : box.top < high * 0.8;
      });
      ready.forEach(function (el) { el.classList.add("in"); el.dispatchEvent(new Event("arrived")); });
    }
    function ask() {
      if (!asked) { asked = true; requestAnimationFrame(function () { look(false); }); }
      clearTimeout(rest);
      rest = setTimeout(function () { look(true); }, 350);
    }
    window.addEventListener("scroll", ask, { passive: true });
    window.addEventListener("resize", ask);
    new ResizeObserver(ask).observe(document.body);
    var gone = new IntersectionObserver(function (list) {
      list.forEach(function (e) {
        var box = e.boundingClientRect;
        if (still || e.isIntersecting || !box.height) return;
        var below = box.top > innerHeight / 2;
        if (!below && !e.target.matches(both)) return;
        e.target.classList.toggle("from-top", !below);
        e.target.classList.remove("in");
        e.target.dispatchEvent(new Event("left"));
      });
    }, { rootMargin: "110px 0px 110px 0px" });
    els.forEach(function (el) { gone.observe(el); });
    ask();
  }
  function at(t, k) {
    if (t <= k[0][0]) return k[0][1];
    for (var i = 1; i < k.length; i++) {
      if (t <= k[i][0]) {
        var p = (t - k[i - 1][0]) / (k[i][0] - k[i - 1][0]);
        return k[i - 1][1] + (k[i][1] - k[i - 1][1]) * p * p * (3 - 2 * p);
      }
    }
    return k[k.length - 1][1];
  }
  var f = function (n) { return n.toFixed(2); };
  var stairs = document.querySelector(".stairs");
  var birdShape = stairs.querySelector(".bird").cloneNode(true);
  function rig(g) {
    var torso = g.querySelector(".torso"), tail = g.querySelector(".tail");
    var wing = g.querySelector(".wing"), far = g.querySelector(".far-wing"), face = g.querySelector(".face");
    var legs = [g.querySelector(".leg-far"), g.querySelector(".leg-near")];
    return function (s) {
      var puff = s.puff || 1;
      g.setAttribute("transform", "translate(" + f(s.x) + " " + f(s.y) + ") scale(" + s.size + ")");
      torso.setAttribute("transform", "translate(0 " + f(s.dy || 0) + ") rotate(" + f(s.tilt || 0) + " 0 -30)" +
        (puff === 1 ? "" : " translate(0 -34) scale(" + puff.toFixed(3) + ") translate(0 34)"));
      tail.setAttribute("transform", "rotate(" + f(s.tail || 0) + " -24 -34)");
      wing.setAttribute("transform", "rotate(" + f(s.wing || 0) + " 6 -41)");
      far.setAttribute("transform", "translate(5 -3) rotate(" + f((s.wing || 0) * 1.06) + " 4 -41)");
      face.setAttribute("transform", "rotate(" + f(s.up || 0) + " 16 -57) translate(14.8 0) scale(" + f(s.turn === undefined ? 1 : s.turn) + " 1) translate(-14.8 0)");
      var tilt = (s.tilt || 0) * Math.PI / 180, c = Math.cos(tilt), n = Math.sin(tilt), tuck = s.tuck || 0;
      [-7, 7].forEach(function (lx, i) {
        var hx = lx * c - 13 * n, hy = lx * n + 13 * c - 30 + (s.dy || 0);
        var fx = lx + 1, fy = -1.6;
        fx += (hx - 5 - fx) * tuck; fy += (hy + 7 - fy) * tuck;
        var d = Math.hypot(fx - hx, fy - hy), bend = Math.sqrt(Math.max(0, 81 - d * d / 4));
        var kx = (hx + fx) / 2 + (fy - hy) / (d || 1) * bend, ky = (hy + fy) / 2 - (fx - hx) / (d || 1) * bend;
        if (kx > (hx + fx) / 2) kx = hx + fx - kx;
        legs[i].setAttribute("d", "M" + f(hx) + " " + f(hy) + "L" + f(kx) + " " + f(ky) + "L" + f(fx) + " " + f(fy) +
          "M" + f(fx - 4) + " " + f(fy) + "H" + f(fx + 8));
      });
    };
  }
  function hop(u, a, b, high, times) {
    var go = times[0], land = times[1], s = { x: a.x, y: a.y, dy: 0, tilt: 0, tail: 0, wing: 0, tuck: 0 };
    if (u < go) {
      s.dy = at(u, [[0, 0], [go - 30, 8]]); s.tilt = at(u, [[0, 0], [go - 30, 9]]); s.tail = at(u, [[0, 0], [go - 30, 10]]);
    } else if (u < land) {
      var p = (u - go) / (land - go), rise = b.y < a.y ? 1 - Math.pow(1 - p, 1.7) : p;
      s.x = a.x + (b.x - a.x) * (p * p * (3 - 2 * p) * .5 + p * .5);
      s.y = a.y + (b.y - a.y) * rise - high * 4 * p * (1 - p);
      s.dy = at(p, [[0, 8], [.14, -3], [.86, -2], [1, 3]]);
      s.tilt = at(p, [[0, 9], [.16, -17], [.6, -4], [1, 6]]);
      s.tail = at(p, [[0, 10], [.25, -12], [.75, -6], [1, 8]]);
      s.wing = at(p, [[0, 0], [.2, 108], [.42, 14], [.64, 100], [.86, 30], [1, 34]]);
      s.tuck = at(p, [[0, 0], [.22, 1], [.72, 1], [.96, 0]]);
    } else {
      s.x = b.x; s.y = b.y;
      s.dy = at(u - land, [[0, 3], [90, 9], [220, -2], [330, 0]]);
      s.tilt = at(u - land, [[0, 6], [90, 7], [230, -2], [340, 0]]);
      s.tail = at(u - land, [[0, 8], [110, 13], [250, -5], [370, 0]]);
      s.wing = at(u - land, [[0, 34], [100, 12], [200, 0]]);
    }
    return s;
  }
  function story(el, pose, end, delay, idle) {
    var frame = 0, wait = 0;
    function stop() { cancelAnimationFrame(frame); clearTimeout(wait); }
    el.story = { pose: pose, end: end };
    if (still) { pose(end); return; }
    pose(0);
    el.addEventListener("arrived", function () {
      stop(); pose(0);
      wait = setTimeout(function () {
        var from = null;
        frame = requestAnimationFrame(function go(now) {
          if (from === null) from = now;
          var t = now - from;
          pose(Math.min(t, end));
          if (t >= end && idle) idle(t - end);
          if (t < end || idle) frame = requestAnimationFrame(go);
        });
      }, delay);
    });
    el.addEventListener("left", function () { stop(); pose(0); });
  }
  (function () {
    var draw = rig(stairs.querySelector(".bird")), lit = stairs.querySelector(".lit"), eye = $(".bird .eye, .bird .glint", stairs);
    var ground = { x: -62, y: 674 }, first = { x: 76, y: 590 }, HOP = 1700, LAND = HOP + 760, END = 4600, LOOP = 14000;
    function blink(shut) { eye.forEach(function (el) { el.style.transform = shut ? "scaleY(.12)" : ""; }); }
    function pose(t) {
      var s = hop(t - HOP, ground, first, 74, [230, 760]);
      if (t < HOP) s = { x: ground.x, y: ground.y };
      s.up = at(t, [[250, 0], [650, -24], [1250, -24], [1600, 0], [3000, 0], [3350, -24], [4150, -24], [4500, 0]]);
      s.tail = (s.tail || 0) + at(t, [[3000, 0], [3130, -11], [3290, 5], [3420, 0]]);
      s.size = 1.16;
      draw(s); blink(false);
      lit.style.opacity = f(Math.max(0, Math.min(1, (t - LAND) / 320)));
    }
    function idle(v) {
      var u = v % LOOP, s = { x: first.x, y: first.y, size: 1.16 };
      var fluff = at(u, [[6400, 0], [6560, 1], [7050, 1], [7250, 0]]), buzz = Math.sin((u - 6400) / 130 * Math.PI * 2);
      s.turn = at(u, [[1900, 1], [2010, -1], [5000, -1], [5110, 1]]);
      s.up = at(u, [[2700, 0], [3000, 14], [4300, 14], [4600, 0], [9200, 0], [9600, -24], [11600, -24], [12000, 0]]);
      s.dy = at(u, [[1820, 0], [1940, 2.5], [2160, 0], [4920, 0], [5040, 2.5], [5260, 0]]);
      s.tilt = 7 * fluff * buzz;
      s.wing = fluff * (32 + 28 * buzz);
      s.tail = -14 * fluff * buzz + at(u, [[3500, 0], [3620, -11], [3780, 3], [3900, 0], [10300, 0], [10420, -12], [10580, 4], [10700, 0]]);
      s.puff = 1 + .016 * Math.sin(v / 620) * Math.min(1, v / 900) + .06 * fluff;
      draw(s);
      blink([900, 1820, 3950, 5900, 8300, 8520, 11000, 12900].some(function (b) { return u > b && u < b + 130; }));
    }
    story(stairs, pose, END, 700, idle);
  })();
  (function () {
    var box = document.querySelector(".rain"), svg = box.querySelector("svg");
    var g = svg.querySelector(".bird-here");
    g.parentNode.replaceChild(birdShape.cloneNode(true), g);
    var draw = rig(svg.querySelector(".bird"));
    var gores = $(".gore", svg), ribs = svg.querySelector(".ribs"), shine = svg.querySelector(".shine"), tips = $(".tips circle", svg);
    var stretch = svg.querySelector(".stretch"), runner = svg.querySelector(".runner");
    var fall = svg.querySelector(".rain-fall"), run = svg.querySelector(".rain-run"), splash = svg.querySelector(".rain-splash");
    var rings = svg.querySelector(".rings"), pool = [];
    for (var i = 0; i < 64; i++) {
      pool.push(rings.appendChild(document.createElementNS("http://www.w3.org/2000/svg", "ellipse")));
    }
    var CX = 400, TOP = 96, R = 262, GROUND = 548, A = [-90, -60, -30, 0, 30, 60, 90];
    var mix = function (a, b, k) { return a + (b - a) * k; };
    function rib(i, k) {
      var sn = Math.sin(A[i] * Math.PI / 180), cs = Math.cos(A[i] * Math.PI / 180);
      var tx = mix(CX + 17 * sn, CX + R * sn, k), ty = mix(392 + 12 * cs, 284 + 32 * cs, k);
      return { tx: tx, ty: ty, qx: mix(CX + 46 * sn, CX + R * sn * .93, k), qy: mix(TOP + 150, TOP + 6, k) };
    }
    var on = function (r, p) {
      var q = 1 - p;
      return { x: q * q * CX + 2 * q * p * r.qx + p * p * r.tx, y: q * q * TOP + 2 * q * p * r.qy + p * p * r.ty };
    };
    function umbrella(k) {
      var all = A.map(function (_, i) { return rib(i, k); }), ry = mix(432, 346, Math.min(1, k));
      gores.forEach(function (el, i) {
        var a = all[i], b = all[i + 1], mx = (a.tx + b.tx) / 2, my = (a.ty + b.ty) / 2 + mix(8, -24, Math.min(1, k));
        el.setAttribute("d", "M" + CX + " " + TOP + "Q" + f(a.qx) + " " + f(a.qy) + " " + f(a.tx) + " " + f(a.ty) +
          "Q" + f(mx) + " " + f(my) + " " + f(b.tx) + " " + f(b.ty) + "Q" + f(b.qx) + " " + f(b.qy) + " " + CX + " " + TOP + "Z");
      });
      ribs.setAttribute("d", all.map(function (r) { return "M" + CX + " " + TOP + "Q" + f(r.qx) + " " + f(r.qy) + " " + f(r.tx) + " " + f(r.ty); }).join(""));
      all.forEach(function (r, i) { tips[i].setAttribute("cx", f(r.tx)); tips[i].setAttribute("cy", f(r.ty)); });
      var p1 = on(all[1], .3), p2 = on(all[1], .66);
      shine.setAttribute("d", "M" + f(p1.x + 13) + " " + f(p1.y + 5) + "Q" + f(on(all[1], .46).x + 14) + " " + f(on(all[1], .46).y) + " " + f(p2.x + 16) + " " + f(p2.y));
      stretch.setAttribute("d", [0, 1, 2, 4, 5, 6].map(function (i) {
        var m = on(all[i], .62);
        return "M" + CX + " " + f(ry) + "L" + f(m.x) + " " + f(m.y);
      }).join(""));
      runner.setAttribute("transform", "translate(0 " + f(ry) + ")");
    }
    var edge = [], last = rib(6, 1);
    for (var s = 0; s <= 40; s++) { var pt = on(last, s / 40); edge.push(pt); }
    var right = last.tx;
    function along(dx) { 
      for (var i = 1; i < edge.length; i++) {
        if (edge[i].x - CX >= dx) {
          var a = edge[i - 1], b = edge[i], p = (dx - (a.x - CX)) / ((b.x - a.x) || 1);
          return a.y + (b.y - a.y) * p;
        }
      }
      return edge[edge.length - 1].y;
    }
    var seed = 7, rnd = function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    var drops = [], V = .8, SKY = -240;
    for (var t = 0; t < 5600; t += t < 1150 ? 45 : t < 4200 ? 13 : 13 + (t - 4200) / 9) {
      var x = -180 + rnd() * 1120, dry = Math.abs(x - CX) < right - CX + 10;
      if (dry && t < 1150) x = x < CX ? x - 2 * R : x + 2 * R;
      var covered = Math.abs(x - CX) <= right - CX;
      var hit = covered ? along(Math.abs(x - CX)) - 3 : GROUND + 4 + rnd() * 46;
      drops.push({ t: t, x: x, hit: hit, covered: covered, th: t + (hit - SKY) / V, slide: rnd() < .2, gx: GROUND + 6 + rnd() * 34 });
    }
    var END = 8200;
    function weather(t) {
      var d = "", dr = "", ds = "", used = 0;
      function ring(x, y, age) {
        if (age < 0 || age > 420 || used >= pool.length) return;
        var p = age / 420, el = pool[used++];
        el.setAttribute("cx", f(x)); el.setAttribute("cy", f(y));
        el.setAttribute("rx", f(3 + 19 * p)); el.setAttribute("ry", f(1 + 5 * p));
        el.style.opacity = f(1 - p);
      }
      drops.forEach(function (o) {
        if (t < o.t) return;
        if (t < o.th) {
          var y = SKY + V * (t - o.t);
          d += "M" + f(o.x) + " " + f(y - 27) + "v27";
          return;
        }
        var age = t - o.th;
        if (!o.covered) { ring(o.x, o.hit, age); return; }
        if (age < 130) {
          var p = age / 130, w = 4 + 9 * p, up = 9 * Math.sin(p * Math.PI);
          ds += "M" + f(o.x - w) + " " + f(o.hit - up) + "l-3 -3M" + f(o.x + w) + " " + f(o.hit - up) + "l3 -3";
        }
        if (!o.slide) return;
        var side = o.x < CX ? -1 : 1, from = Math.abs(o.x - CX), to = right - CX, time = 140 + (to - from) * 2.1;
        if (age < time) {
          var q = age / time, dx = from + (to - from) * q * q, yy = along(dx) - 4;
          dr += "M" + f(CX + side * dx - 4) + " " + f(yy) + "a4 4 0 1 0 8 0a4 4 0 1 0 -8 0";
          return;
        }
        var drip = age - time, ex = CX + side * (to + 3), dy = edge[edge.length - 1].y + .00075 * drip * drip + .12 * drip;
        if (dy < o.gx) d += "M" + f(ex) + " " + f(dy - 11) + "v11";
        else {
          var dur = (-.12 + Math.sqrt(.0144 + .003 * (o.gx - edge[edge.length - 1].y))) / .0015;
          ring(ex, o.gx, drip - dur);
        }
      });
      for (var i = used; i < pool.length; i++) pool[i].style.opacity = 0;
      fall.setAttribute("d", d); run.setAttribute("d", dr); splash.setAttribute("d", ds);
    }
    story(box, function (t) {
      umbrella(at(t, [[380, 0], [1050, 1.035], [1260, 1]]));
      var shake = at(t, [[2500, 0], [2640, 1], [3060, 1], [3220, 0]]), buzz = Math.sin((t - 2500) / 130 * Math.PI * 2);
      draw({
        x: 262, y: GROUND, size: 1.6,
        dy: shake * 2 + at(t, [[1100, 0], [1220, 4], [1420, 0]]),
        tilt: 8 * shake * buzz, puff: 1 + .07 * shake,
        wing: shake * (34 + 30 * buzz), tail: 16 * shake * -buzz,
        up: at(t, [[1100, 0], [1250, -8], [1900, -8], [2150, 0], [3500, 0], [3750, -27], [5600, -27], [6100, -16]])
      });
      weather(t);
    }, END, 250);
  })();
  (function () {
    var box = document.querySelector(".pond-scene"), svg = box.querySelector("svg");
    var g = svg.querySelector(".bird-here");
    g.parentNode.replaceChild(birdShape.cloneNode(true), g);
    var draw = rig(svg.querySelector(".bird"));
    var stones = $(".stone", svg).map(function (el) { return { x: +el.dataset.x, y: +el.dataset.y, w: +el.dataset.w }; });
    var rings = $(".ponds-rings .ring", svg);
    var frog = svg.querySelector(".frog"), frogAll = svg.querySelector(".frog-all"), frogShade = svg.querySelector(".frog-shade");
    var leg = svg.querySelector(".frog-leg"), arm = svg.querySelector(".frog-arm"), haunch = $(".haunch", svg), foot = $(".foot", svg), hand = $(".hand", svg);
    var leaves = $(".leaf", svg), leafRings = $(".leaf-rings .ring", svg), birdX = 0;
    var throat = svg.querySelector(".frog-throat"), look = svg.querySelector(".frog-look"), lid = svg.querySelector(".frog-lid");
    var HOP = 980, from = 0, size = 1.15, END = 0, now = 0;
    var mid = matchMedia("(max-width:900px)"), small = matchMedia("(max-width:640px)");
    var LOW = .42;
    function fish(el, o) {
      var part = function (c) { return el.querySelector("." + c); }, eyes = el.querySelectorAll(".fish-eye"), N = 16;
      function spot(s) {
        var turn = Math.PI * o.r, side = 2 * o.half, all = 2 * (turn + side);
        s = ((s % all) + all) % all;
        if (s < side) return [-o.half + s, -o.r];
        s -= side;
        if (s < turn) return [o.half + o.r * Math.sin(s / o.r), -o.r * Math.cos(s / o.r)];
        s -= turn;
        if (s < side) return [o.half - s, o.r];
        s -= side;
        return [-o.half - o.r * Math.sin(s / o.r), o.r * Math.cos(s / o.r)];
      }
      function thick(u) {
        if (u < .3) return Math.sqrt(1 - Math.pow((.3 - u) / .32, 2));
        return .2 + .8 * (.5 + .5 * Math.cos(Math.PI * (u - .3) / .7));
      }
      var STEP = 2, trail, head, angle, wag, v, fright, tight = o.long > 60 ? 46 : 26;
      function all() { return 2 * (Math.PI * o.r + 2 * o.half); }
      function wrap(n) { return ((n % all()) + all()) % all(); }
      o.place = function () {
        o.s = wrap(o.start); trail = []; wag = 0; v = o.speed; fright = -1e6; o.left = 0;
        for (var d = 0; d <= o.long * 1.5 + 20; d += STEP) trail.push(spot(o.s - d));
        head = trail[0].slice();
        var next = spot(o.s + 1);
        angle = Math.atan2(next[1] - head[1], next[0] - head[0]);
      };
      function room(from) {
        return Math.min.apply(null, school.map(function (two) { return two === o ? 1e6 : wrap(two.s - two.long * 1.3 - from); }));
      }
      function free(from) {
        return school.every(function (two) {
          return two === o || (wrap(two.s - from) > two.long * 1.3 + 90 && wrap(from - two.s) > o.long * 1.3 + 30);
        });
      }
      o.flee = function (t, x, y) {
        if (t - fright < 620) return;
        fright = t;
        var ahead = (x - o.x - head[0]) * Math.cos(angle) + ((y - o.y) / LOW - head[1]) * Math.sin(angle) + o.long * .4;
        var other = wrap(4 * o.half + Math.PI * o.r - o.s), side = 2 * o.half, lane = o.s < side || (o.s > side + Math.PI * o.r && o.s < 2 * side + Math.PI * o.r);
        if (ahead > 0 && lane && free(other)) o.s = other;
        else school.forEach(function (two) {
          if (two !== o && wrap(two.s - two.long * 1.3 - o.s) < 170) two.bolt(t);
        });
      };
      o.bolt = function (t) { if (t - fright > 620) fright = t; };
      o.near = function (x, y, reach) {
        return [0, .35, .7, 1].some(function (u) {
          var p = trail[Math.round(u * o.long / STEP)];
          return Math.hypot(o.x + p[0] - x, o.y + p[1] * LOW - y) < o.fat + reach;
        });
      };
      function move(t, dt) {
        var scared = t - fright, gap = room(o.s), want = o.speed + (o.dart ? o.dart / o.wait * Math.cos(t / o.wait) : 0);
        if (scared < 260) want = o.dash; else want += (o.dash - want) * Math.exp(-(scared - 260) / 360);
        if (gap < 46 || gap > all() - 30) want = Math.min(want, o.speed * .55);
        v += (want - v) * Math.min(1, dt / (want > v ? 45 : 130));
        wag += dt / o.beat * (1 + 2.6 * Math.max(0, v - o.speed) / (o.dash - o.speed));
        var goal = spot(o.s + 44), turn = Math.atan2(goal[1] - head[1], goal[0] - head[0]) - angle, most = v * dt / tight;
        turn = Math.atan2(Math.sin(turn), Math.cos(turn));
        angle += Math.max(-most, Math.min(most, turn));
        head[0] += Math.cos(angle) * v * dt; head[1] += Math.sin(angle) * v * dt;
        for (var way = Math.hypot(head[0] - trail[0][0], head[1] - trail[0][1]); way >= STEP; way -= STEP) {
          trail.unshift([trail[0][0] + (head[0] - trail[0][0]) * STEP / way, trail[0][1] + (head[1] - trail[0][1]) * STEP / way]);
          trail.pop();
        }
        o.left = way;
        var a = spot(o.s), b = spot(o.s + 1);
        o.s = wrap(o.s + Math.max(0, (head[0] - a[0]) * (b[0] - a[0]) + (head[1] - a[1]) * (b[1] - a[1])));
      }
      function been(d) {
        if (d <= o.left) { var k0 = o.left ? d / o.left : 1; return [head[0] + (trail[0][0] - head[0]) * k0, head[1] + (trail[0][1] - head[1]) * k0]; }
        var n = (d - o.left) / STEP, i = Math.min(trail.length - 2, Math.floor(n)), k = n - i, a = trail[i], b = trail[i + 1];
        return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
      }
      o.swim = function (t, dt) {
        for (var n = Math.ceil(dt / 8), i = 1; i <= n; i++) move(t - dt + dt * i / n, dt / n);
      };
      o.draw = function () {
        var quick = Math.max(0, v - o.speed) / (o.dash - o.speed);
        function back(u) {
          var p = been(u * o.long), a = been(Math.max(0, u * o.long - 3)), b = been(u * o.long + 3), dx = a[0] - b[0], dy = a[1] - b[1], l = Math.hypot(dx, dy) || 1;
          dx /= l; dy /= l;
          var swing = o.fat * (.62 + .3 * quick) * u * u * Math.sin(wag - u * 3.4);
          return { x: o.x + p[0] - dy * swing, y: o.y + (p[1] + dx * swing) * LOW, gx: -dy, gy: dx * LOW };
        }
        function across(u) {
          var a = back(Math.max(0, u - .05)), b = back(u + .05), dx = a.x - b.x, dy = a.y - b.y, l = Math.hypot(dx, dy) || 1;
          return { x: -dy / l, y: dx / l };
        }
        function tube(u0, u1, r, up, ends) {
          var left = [], right = [], dots = "";
          for (var i = 0; i <= N; i++) {
            var k = i / N, u = u0 + (u1 - u0) * k, p = back(u), n = across(u), w = o.fat * thick(u), y = p.y - up * w;
            var m = w * r * (ends ? Math.sqrt(Math.max(0, 1 - Math.pow(2 * k - 1, 2))) : 1);
            left.push(f(p.x + n.x * m) + " " + f(y + n.y * m));
            right.unshift(f(p.x - n.x * m) + " " + f(y - n.y * m));
            dots += "M" + f(p.x - m) + " " + f(y) + "a" + f(m) + " " + f(m) + " 0 1 1 " + f(2 * m) + " 0a" + f(m) + " " + f(m) + " 0 1 1 " + f(-2 * m) + " 0Z";
          }
          return "M" + right.join("L") + "L" + left.join("L") + "Z" + dots;
        }
        var body = tube(0, 1, 1, 0);
        part("fish-under").setAttribute("d", body);
        part("fish-shade").setAttribute("d", body);
        part("fish-shade").setAttribute("transform", "translate(0 " + f(o.fat * .95) + ")");
        part("fish-body").setAttribute("d", tube(.01, 1, .84, .16));
        part("fish-patch").setAttribute("d", o.patches.map(function (p) { return tube(p[0], p[1], p[2], .3, true); }).join(""));
        part("fish-shine").setAttribute("d", tube(.16, .5, .1, .66, true));
        var e = back(.97), z = back(1.3), m = back(1.16), n = across(1.05), g = o.fat * .92, h = o.fat * .16;
        function pt(p, k) { return f(p.x + n.x * k) + " " + f(p.y + n.y * k); }
        part("fish-tail").setAttribute("d", "M" + pt(e, h) + "Q" + pt(m, h) + " " + pt(z, g) + "Q" + pt(m, g * .25) + " " + pt(m, 0) + "Q" + pt(m, -g * .25) + " " + pt(z, -g) + "Q" + pt(m, -h) + " " + pt(e, -h) + "Z");
        var a = back(.3), b = back(.5), c = back(.64), top = o.fat;
        part("fish-top").setAttribute("d", "M" + f(a.x) + " " + f(a.y - top * .82) + "Q" + f(b.x) + " " + f(b.y - top * 1.75) + " " + f(c.x) + " " + f(c.y - top * 1.2) + "L" + f(c.x) + " " + f(c.y - top * .5) + "Q" + f(b.x) + " " + f(b.y - top * .62) + " " + f(a.x) + " " + f(a.y - top * .82) + "Z");
        var root = back(.27), low = back(.36), tip = back(.5), row = (1 - .3 * quick) * (1 + .16 * Math.sin(wag / 2.3));
        [["far-fin", root.gy > 0 ? -1 : 1], ["near-fin", root.gy > 0 ? 1 : -1]].forEach(function (one) {
          var d = one[1] * o.fat, y = o.fat * .2;
          function at2(p, k) { return f(p.x + p.gx * d * k) + " " + f(p.y + p.gy * d * k + y); }
          part(one[0]).setAttribute("d", "M" + at2(root, .8) + "Q" + at2(low, 2.3 * row) + " " + at2(tip, 2.3 * row) + "Q" + at2(tip, 1.2) + " " + at2(low, .8) + "Z");
        });
        var head = back(.13);
        [1, -1].forEach(function (d, i) {
          var side = d * head.gy / LOW;
          eyes[i].setAttribute("cx", f(head.x + d * head.gx * o.fat * .62));
          eyes[i].setAttribute("cy", f(head.y + d * head.gy * o.fat * .62 - o.fat * .3));
          eyes[i].setAttribute("r", f(o.fat * o.eye));
          eyes[i].style.opacity = f(Math.max(0, Math.min(1, 3 + side * 4)));
        });
      };
      return o;
    }
    var pond = $(".fish", svg), school = [
      fish(pond[0], { y: 362, r: 58, long: 112, fat: 17, speed: .062, dash: .44, beat: 230, eye: .13, patches: [[.03, .24, .6], [.36, .62, .66], [.72, .92, .7]] }),
      fish(pond[1], { y: 362, r: 58, long: 36, fat: 6.4, speed: .062, dash: .4, beat: 120, dart: 34, wait: 2100, eye: .2, patches: [[.4, .7, .5]] }),
      fish(pond[2], { y: 362, r: 58, long: 29, fat: 5.2, speed: .062, dash: .4, beat: 105, dart: 26, wait: 1700, eye: .2, patches: [[.4, .7, .5]] })
    ];
    function loop(x, half) {
      var all = 2 * (Math.PI * 58 + 2 * half);
      school.forEach(function (one, i) { one.x = x; one.half = half; one.start = [half * 1.1, half * 1.1 + all * .5, half * 1.1 + all * .5 - 128][i]; one.place(); });
    }
    function pose(t) {
      now = t;
      var hops = 6 - from, k = Math.min(hops - 1, Math.floor(t / HOP)), s;
      if (t < hops * HOP) s = hop(t - k * HOP, stones[from + k], stones[from + k + 1], 66, [190, 640]);
      else {
        var v = t - hops * HOP;
        s = { x: stones[6].x, y: stones[6].y };
        s.turn = at(v, [[380, 1], [480, -1]]);
        s.tail = at(v, [[380, 0], [520, -10], [700, 0]]);
        s.dy = at(v, [[380, 0], [480, 3], [640, 0]]);
      }
      s.size = size;
      draw(s);
      birdX = s.x;
      rings.forEach(function (el, i) {
        var age = t - ((i - from - 1) * HOP + 640), p = age / 850;
        var live = i > from && p > 0 && p < 1;
        el.style.opacity = live ? f(.85 * (1 - p)) : 0;
        if (live) {
          el.setAttribute("rx", f(stones[i].w / 2 + 6 + 46 * p));
          el.setAttribute("ry", f(9 + 17 * p));
        }
      });
    }
    function frame() {
      var narrow = small.matches, half = mid.matches;
      svg.setAttribute("viewBox", narrow ? "880 0 710 420" : half ? "440 0 1160 420" : "0 0 1600 420");
      from = narrow ? 4 : half ? 2 : 0;
      size = narrow ? 1.35 : 1.15;
      END = (6 - from) * HOP + 900;
      if (narrow) loop(1235, 255); else if (half) loop(1020, 470); else loop(800, 650);
      pose(still ? END : Math.min(now, END));
    }
    frame();
    mid.addEventListener("change", frame); small.addEventListener("change", frame);
    story(box, pose, 9000, 600);
    var SEATS = [[1160, 391], [1286, 363], [1440, 389]], DUCK = 170, UP = 640, seat = 1, trip = null, clock = 0;
    function scare(e) {
      if (trip && clock - trip.start < DUCK + UP + 260) return;
      var spot = frog.getBoundingClientRect(), left = e.clientX < spot.left + spot.width / 2;
      var next = seat !== 1 ? 1 : left ? 2 : 0;
      trip = { start: clock, from: seat, to: next };
      seat = next;
    }
    function ease(p) { p = Math.max(0, Math.min(1, p)); return p * p * (3 - 2 * p); }
    function hopping(t) {
      var x = SEATS[seat][0], y = SEATS[seat][1], duck = 0, air = 0, lean = 0, high = 0, eyes = null, dip = [0, 0, 0];
      leafRings.forEach(function (el) { el.style.opacity = 0; });
      (trip ? [trip] : []).forEach(function (one) {
        var v = t - one.start - DUCK, a = SEATS[one.from], b = SEATS[one.to], way = b[0] > a[0] ? 1 : -1;
        if (v < 0) {
          x = a[0]; y = a[1]; eyes = way * 1.9;
          duck = .2 * ease((v + DUCK) / DUCK);
          dip[one.from] = 2.4 * ease((v + DUCK) / DUCK);
          return;
        }
        x = b[0]; y = b[1];
        if (v < UP) {
          var p = v / UP;
          x = a[0] + (b[0] - a[0]) * p; y = a[1] + (b[1] - a[1]) * p;
          high = 4 * p * (1 - p) * 44;
          air = ease(p / .28) * (1 - ease((p - .62) / .38));
          duck = .2 * (1 - ease(p / .14)) - .09 * ease(p / .2) * (1 - ease((p - .3) / .3));
          lean = way * 13 * Math.sin(Math.PI * 2 * Math.min(1, p)) * .7 + way * 4 * Math.sin(Math.PI * p);
          eyes = way * 1.9;
        } else duck = .2 * Math.exp(-(v - UP) / 150) * Math.cos((v - UP) / 95) * ease((v - UP) / 50);
        dip[one.from] += 2.4 * Math.exp(-v / 260) * Math.cos(v / 110);
        var w = v - UP;
        if (w > 0) {
          dip[one.to] += 4.6 * Math.exp(-w / 300) * Math.sin(Math.min(w / 110, 20));
          var q = w / 1100, r = leafRings[one.to];
          if (q < 1) { r.style.opacity = f(.7 * (1 - q)); r.setAttribute("rx", f(50 + 34 * q)); r.setAttribute("ry", f(17 + 12 * q)); }
        }
      });
      leaves.forEach(function (el, i) { el.setAttribute("transform", "translate(0 " + f(dip[i]) + ")"); });
      if (!high) SEATS.forEach(function (one, i) { if (one[0] === x) y += dip[i]; });
      frog.setAttribute("transform", "translate(" + f(x) + " " + f(y) + ")");
      frogShade.setAttribute("rx", f(31 - high * .3));
      frogAll.setAttribute("transform", "translate(0 " + f(-high) + ") rotate(" + f(lean) + " 0 -20) scale(" + f(1 + duck * .5) + " " + (1 - duck).toFixed(3) + ")");
      var dl = "", da = "";
      [-1, 1].forEach(function (d, i) {
        dl += "M" + f(d * 12) + " -9L" + f(d * (21 - 3 * air)) + " " + f(-9 + 10 * air) + "L" + f(d * (21 - 5 * air)) + " " + f(-3 + 20 * air);
        foot[i].setAttribute("transform", "translate(" + f(-d * 4 * air) + " " + f(19 * air) + ") rotate(" + f(d * 34 * air) + " " + d * 21 + " 0)");
        haunch[i].setAttribute("transform", "translate(" + d * 13 + " -10) scale(" + f(1 - .26 * air) + ") translate(" + -d * 13 + " 10)");
        var hx = d * (12 + 18 * air), hy = -1 - 25 * air;
        da += "M" + f(d * 14) + " -19Q" + f(d * (16 + 8 * air)) + " " + f(-11 - 3 * air) + " " + f(hx) + " " + f(hy);
        hand[i].setAttribute("transform", "translate(" + f(hx - d * 12) + " " + f(hy + 1) + ") rotate(" + f(-d * 60 * air) + " " + d * 12 + " -1)");
      });
      leg.setAttribute("d", dl); arm.setAttribute("d", da);
      look.setAttribute("transform", "translate(" + f(eyes === null ? Math.max(-1.9, Math.min(1.9, (birdX - x) / 50)) : eyes) + " -.7)");
    }
    var since = null, REST = 17000, eye = $(".bird .eye, .bird .glint", svg);
    function rest(t) {
      if (still) return;
      if (since === null) since = t;
      var v = t - since, u = v % REST, last = stones[6], s = { x: last.x, y: last.y, dy: 0, tilt: 0, tail: 0, wing: 0, tuck: 0 };
      if (u > 12600 && u < 13600) s = hop(u - 12600, last, last, 17, [190, 520]);
      var fluff = at(u, [[7000, 0], [7160, 1], [7650, 1], [7850, 0]]), buzz = Math.sin((u - 7000) / 130 * Math.PI * 2);
      s.turn = at(u, [[3000, -1], [3110, 1], [15200, 1], [15310, -1]]);
      s.up = at(u, [[1100, 0], [1350, 13], [2300, 13], [2600, 0], [3700, 0], [4050, -22], [5700, -22], [6100, 0], [8900, 0], [9250, 17], [11300, 17], [11700, 0]]);
      s.tilt += 7 * fluff * buzz + at(u, [[8800, 0], [9250, 6], [11300, 6], [11700, 0]]);
      s.dy += at(u, [[2920, 0], [3040, 2.5], [3260, 0], [15120, 0], [15240, 2.5], [15460, 0]]);
      s.wing += fluff * (32 + 28 * buzz);
      s.tail += 14 * fluff * -buzz + at(u, [[1500, 0], [1620, -11], [1780, 3], [1900, 0], [5000, 0], [5120, -12], [5280, 4], [5400, 0], [10100, 0], [10220, -11], [10380, 3], [10500, 0]]);
      s.puff = 1 + .016 * Math.sin(v / 620) * Math.min(1, v / 900) + .06 * fluff;
      s.size = size;
      draw(s);
      birdX = s.x;
      var shut = [700, 2700, 2920, 4700, 6500, 8300, 9900, 12100, 14300, 14520, 16200].some(function (b) { return u > b && u < b + 130; });
      eye.forEach(function (el) { el.style.transform = shut ? "scaleY(.12)" : ""; });
    }
    var mouse = null;
    function shy(t, e, reach) {
      var m = svg.getScreenCTM().inverse(), x = m.a * e.clientX + m.e, y = m.d * e.clientY + m.f;
      school.forEach(function (one) { if (one.near(x, y, reach)) one.flee(t, x, y); });
    }
    var swum = 0;
    function swim(t) {
      var gone = Math.min(50, Math.max(0, t - swum));
      swum = t;
      if (mouse) shy(t, mouse, 34);
      school.forEach(function (one) { if (gone) one.swim(t, gone); });
      school.forEach(function (one) { one.draw(); });
      hopping(t);
      if (now >= END) rest(t);
      else if (since !== null) { since = null; eye.forEach(function (el) { el.style.transform = ""; }); }
      var puff = 1 + .13 * Math.max(0, Math.sin(t / 420));
      throat.setAttribute("transform", "translate(0 -26) scale(" + f(1 + (puff - 1) * .6) + " " + f(puff) + ") translate(0 26)");
      var b = t % 4300;
      lid.style.visibility = (b > 2600 && b < 2740) || (b > 2900 && b < 3020) ? "visible" : "hidden";
    }
    var swimming = 0, before = null;
    swim(0);
    if (still) return;
    frog.addEventListener("pointerenter", scare);
    frog.addEventListener("pointerdown", scare);
    box.addEventListener("pointermove", function (e) { mouse = e.pointerType === "touch" ? null : { clientX: e.clientX, clientY: e.clientY }; });
    box.addEventListener("pointerleave", function () { mouse = null; });
    box.addEventListener("pointerdown", function (e) { if (e.pointerType === "touch") shy(clock, e, 52); });
    window.addEventListener("scroll", function () { mouse = null; }, { passive: true });
    box.addEventListener("arrived", function () {
      cancelAnimationFrame(swimming); before = null;
      swimming = requestAnimationFrame(function go(time) {
        if (before !== null) clock += time - before;
        before = time;
        swim(clock);
        swimming = requestAnimationFrame(go);
      });
    });
    box.addEventListener("left", function () { cancelAnimationFrame(swimming); });
  })();
  (function () {
    var box = document.querySelector(".team-photo"), photo = box.querySelector("img"), now = 0, asked = 0, round = getComputedStyle(box).borderTopLeftRadius;
    if (still) return;
    function want() {
      var b = box.getBoundingClientRect(), high = innerHeight, from = high * .92, to = Math.min(high * .5 - b.height / 2, high * .3);
      to = Math.max(to, high * .12);
      return Math.max(0, Math.min(1, (from - b.top) / (from - to)));
    }
    function show(p) {
      var e = p * p * (3 - 2 * p);
      box.style.clipPath = "inset(" + (32 * (1 - e)).toFixed(2) + "% round " + round + ")";
      photo.style.transform = "scale(" + (1.22 - .22 * e).toFixed(4) + ")";
    }
    function step() {
      var goal = want();
      now += (goal - now) * .16;
      if (Math.abs(goal - now) < .001) { now = goal; asked = 0; } else asked = requestAnimationFrame(step);
      show(now);
    }
    function ask() { if (!asked) asked = requestAnimationFrame(step); }
    now = want(); show(now);
    window.addEventListener("scroll", ask, { passive: true });
    window.addEventListener("resize", ask);
  })();
  arrivals($("[data-seen]"));
})();
