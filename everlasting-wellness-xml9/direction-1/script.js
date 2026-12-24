(function () {
  var root = document.documentElement;
  var still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var $ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  var last = window.scrollY;
  function stuck() { root.classList.toggle("is-stuck", window.scrollY > 8); }
  window.addEventListener("scroll", function () {
    var y = Math.max(0, window.scrollY);
    stuck();
    if (Math.abs(y - last) < 6) return;
    root.classList.toggle("is-down", y > last && y > 120);
    if (y > last && y > 120) shut();
    last = y;
  }, { passive: true });
  stuck();

  var nav = document.querySelector(".nav"), back = nav.querySelector(".dd-back");
  var dds = $(".dd", nav), now = null, wait = 0, hoverAt = 0;
  var fine = matchMedia("(hover:hover) and (pointer:fine)");
  function place(dd) {
    var b = dd.querySelector(".dd-btn"), p = dd.querySelector(".dd-panel");
    var n = nav.getBoundingClientRect(), r = b.getBoundingClientRect(), w = p.offsetWidth, h = p.offsetHeight;
    var x = r.left + r.width / 2 - w / 2;
    x = Math.max(16, Math.min(root.clientWidth - 16 - w, x)) - n.left;
    p.style.left = x + "px";
    back.style.width = w + "px";
    back.style.height = h + "px";
    back.style.transform = "translateX(" + x + "px)";
  }
  function show(dd) {
    clearTimeout(wait);
    if (now === dd) return;
    back.classList.toggle("fresh", !now);
    var way = now ? (dds.indexOf(dd) > dds.indexOf(now) ? 18 : -18) : 0;
    dds.forEach(function (d) {
      if (d === dd) d.querySelector(".dd-panel").style.setProperty("--from", way + "px");
      d.querySelector(".dd-btn").setAttribute("aria-expanded", d === dd);
    });
    if (now) now.classList.remove("open");
    place(dd);
    void dd.offsetWidth;
    dd.classList.add("open");
    nav.classList.add("open");
    now = dd;
  }
  function shut() {
    clearTimeout(wait);
    if (!now) return;
    now.classList.remove("open");
    now.querySelector(".dd-btn").setAttribute("aria-expanded", "false");
    nav.classList.remove("open");
    now = null;
  }
  dds.forEach(function (dd) {
    dd.addEventListener("pointerenter", function (e) {
      if (e.pointerType !== "mouse") return;
      if (now !== dd) hoverAt = Date.now();
      show(dd);
    });
    dd.addEventListener("pointerleave", function (e) {
      if (e.pointerType !== "mouse") return;
      clearTimeout(wait);
      wait = setTimeout(shut, 260);
    });
    dd.querySelector(".dd-btn").addEventListener("click", function (e) {
      if (now === dd && !(e.detail && fine.matches && Date.now() - hoverAt < 600)) shut(); else show(dd);
    });
    dd.addEventListener("focusout", function (e) { if (now === dd && e.relatedTarget && !dd.contains(e.relatedTarget)) shut(); });
  });
  nav.addEventListener("click", function (e) { if (e.target.closest("a")) shut(); });
  document.addEventListener("click", function (e) { if (!nav.contains(e.target)) shut(); });
  window.addEventListener("resize", shut);

  var btn = document.querySelector(".menu-btn"), word = document.querySelector(".menu-word"), menu = document.getElementById("menu");
  var main = document.querySelector("main"), foot = document.querySelector("footer");
  function setMenu(open) {
    root.classList.toggle("menu-open", open);
    menu.toggleAttribute("data-open", open);
    btn.setAttribute("aria-expanded", open);
    word.textContent = open ? "Close" : "Menu";
    menu.inert = !open;
    main.inert = foot.inert = open;
    if (open) menu.scrollTop = 0;
  }
  btn.addEventListener("click", function () { setMenu(!root.classList.contains("menu-open")); });
  menu.addEventListener("click", function (e) {
    var name = e.target.closest(".m-name");
    if (name) {
      var open = name.getAttribute("aria-expanded") !== "true";
      $(".m-name", menu).forEach(function (other) {
        var on = other === name && open;
        other.setAttribute("aria-expanded", on);
        document.getElementById(other.getAttribute("aria-controls")).classList.toggle("open", on);
      });
    } else if (e.target.closest("a")) setMenu(false);
  });
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    if (root.classList.contains("menu-open")) { setMenu(false); btn.focus(); }
    if (now) { var b = now.querySelector(".dd-btn"); if (now.contains(document.activeElement)) b.focus(); shut(); }
  });
  matchMedia("(min-width:1001px)").addEventListener("change", function (m) { if (m.matches) setMenu(false); });

  var follow = 0;
  function hold(el) {
    cancelAnimationFrame(follow);
    root.style.overflowAnchor = "none";
    var begin = 0, hands = false;
    ["wheel", "touchstart", "keydown"].forEach(function (t) { addEventListener(t, function () { hands = true; }, { once: true, passive: true }); });
    (function step(t) {
      t = t || performance.now();
      begin = begin || t;
      if (t - begin > 720) { root.style.overflowAnchor = ""; return; }
      var top = el.getBoundingClientRect().top;
      if (!hands && top < 87.5) scrollBy({ top: top - 88, behavior: "instant" });
      last = Math.max(0, window.scrollY);
      follow = requestAnimationFrame(step);
    })();
  }
  function openers(items, button) {
    items.forEach(function (item) {
      var b = item.querySelector(button);
      b.addEventListener("click", function () {
        var open = !item.classList.contains("on");
        items.forEach(function (o) {
          var on = o === item && open;
          o.classList.toggle("on", on);
          o.querySelector(button).setAttribute("aria-expanded", on);
        });
        hold(item);
      });
    });
  }
  openers($(".ints .q"), ".q-btn");
  openers($(".ask .q"), ".q-btn");

  var voice = document.querySelector(".voice"), bars = $(".vb", voice), hero = document.querySelector(".hero");
  if (!still && fine.matches) {
    var asked = 0;
    new MutationObserver(function () {
      var here = voice.classList.contains("in"), said = voice.classList.contains("said");
      if (here === said) return;
      clearTimeout(asked);
      if (here) asked = setTimeout(function () { if (voice.classList.contains("in")) voice.classList.add("said"); }, 2600);
      else voice.classList.remove("said");
    }).observe(voice, { attributes: true, attributeFilter: ["class"] });
    hero.addEventListener("pointermove", function (e) {
      if (!voice.classList.contains("said")) return;
      bars.forEach(function (b) {
        var r = b.getBoundingClientRect(), d = Math.abs(e.clientX - r.left - r.width / 2);
        b.style.setProperty("--s", (1 + 0.34 * Math.max(0, 1 - d / 190)).toFixed(3));
      });
    }, { passive: true });
    hero.addEventListener("pointerleave", function () { bars.forEach(function (b) { b.style.setProperty("--s", 1); }); });
  }

  $(".mission").forEach(function (p) {
    var k = 0;
    p.innerHTML = p.textContent.split(" ").map(function (w) { return '<span class="w" style="--k:' + (k++) + '">' + w + "</span>"; }).join(" ");
  });

  var NS = "http://www.w3.org/2000/svg";
  function lines(svg, n) {
    return Array.apply(null, { length: n }).map(function () {
      var p = document.createElementNS(NS, "path");
      svg.appendChild(p);
      return p;
    });
  }
  function voicePath(w, h, k, size, turn, step) {
    var d = "", x, u, a;
    for (x = 0; x <= w; x += step) {
      u = x / w;
      a = h / 2 * (0.015 + Math.pow(u, 2.3)) * size * (0.62 + 0.38 * Math.sin(u * 10 + k * 1.3 + turn * 0.6)) * (1 - k * 0.16);
      d += (x ? "L" : "M") + x.toFixed(1) + " " + (h / 2 + a * Math.sin(u * 40 - turn + k * 0.55)).toFixed(1);
    }
    return d;
  }

  var nv = document.querySelector(".n-voice");
  lines(nv, 12).forEach(function (p, i) {
    var k = i % 6, right = i > 5, w = (150 + k * 52) * (right ? -1 : 1), x = right ? 1600 : 0, y = 200, r = 60 + k * 23;
    p.setAttribute("d", "M" + x + " " + (y - r) + "C" + (x + w) + " " + (y - r) + " " + (x + w) + " " + (y + r) + " " + x + " " + (y + r));
    p.style.setProperty("--k", k);
  });

  var CAST = {
    play: {
      time: 9.4,
      people: {
        ma: { x: 222, y: 366, up: 104, out: 36, a: 54, b: 50 },
        ba: { x: 374, y: 384, up: 44, out: 14, a: 24, b: 22 },
        to: { x: 514, y: 358, up: 48, out: 15, a: 25, b: 23, legs: { out: 10, foot: 408, a: 26, b: 25 } },
        mb: { x: 668, y: 366, up: 104, out: 36, a: 54, b: 50 }
      },
      pose: function (t) {
        var drum = bump(t, .3, .6, 2.35, 2.7), beat = Math.sin((t - .45) * 11);
        var up = bump(t, 2.3, 3.05, 4.2, 4.95), s = wave(t, 3, 4.3, 16);
        var hi = bump(t, 4.55, 5.1, 6.6, 7.15), j = hop(t, 5.15, .7) + hop(t, 5.88, .7), sq = dip(t, 4.95, .34) + dip(t, 5.74, .22) + dip(t, 6.5, .34);
        var cl = bump(t, 6.7, 7.3, 8.5, 9.15), c = near(t, 7.3, 8.5, 4), d = 6 * sq - 16 * j;
        return {
          ma: { lean: 1 - 3 * up + .5 * s, tilt: 5 - 8 * up + 1.2 * s, look: [mix(13, 5, up), 7], l: [[176, 350, 1], [136 + 4 * s, 222 + 3 * s, -1], up], r: [[262, 350, -1]], held: mix(24, -8, up) - 58 * Math.sin(Math.PI * up) + 15 * s },
          ba: { lean: 1.6 * drum * beat, tilt: -4 + 3 * drum * beat, look: [0, 5], l: [[356, 380, 1], [352 - 4 * Math.max(0, beat), 379 - 26 * Math.max(0, beat), 1], drum], r: [[392, 380, -1], [396 + 4 * Math.max(0, -beat), 379 - 26 * Math.max(0, -beat), -1], drum] },
          to: { dy: d, foot: -16 * j, tilt: 4 - 6 * hi, look: [10, 2], l: [[484, 358 + d, 1], [472, 268 + d, -1], hi], r: [[544, 358 + d, -1], [556, 268 + d, 1], hi] },
          mb: { lean: -1.4 + 1 * cl, tilt: -6 + 3 * cl + 1.6 * cl * c, look: [-14, 6], l: [[656, 351, 1], [661 - 17 * (1 - c), 312 - 5 * (1 - c), 1, .86], cl], r: [[680, 351, -1], [675 + 17 * (1 - c), 312 - 5 * (1 - c), -1, .86], cl] }
        };
      },
      after: function (hand, q) { move("rattle", hand.ma.l, q.ma.held); }
    },
    parents: {
      time: 8.6,
      people: {
        a: { x: 196, y: 268, up: 96, out: 33, a: 50, b: 47 },
        b: { x: 340, y: 268, up: 96, out: 33, a: 50, b: 48 },
        c: { x: 484, y: 268, up: 102, out: 37, a: 54, b: 50 }
      },
      pose: function (t) {
        var k = Math.min((t - .2) / 1.25, (5 - t) / 1.35), say = soft(k / .8), low = soft((k - .12) / .88), w = near(t, 1.45, 3.45, 2);
        var on = bump(t, 2.8, 3.7, 5.5, 6.4), pat = on * near(t, 3.75, 5.2, 3);
        var ha = bump(t, 5.1, 5.7, 7.5, 8.2), sh = wave(t, 5.6, 7.5, 20);
        return {
          a: { lean: -1.4 * say, tilt: 4 - 5 * say + 1.5 * w, look: [12, 2], l: [[172, 272, 1], 0, 0, [122, say, 252 + 12 * w, low]], r: [[220, 272, -1]] },
          b: { lean: -3 * on, tilt: -4 - 3 * on, look: [mix(-8, -14, on), 2], l: [[316, 272, 1], [247, 170 - 7 * pat, -1, .8], on], r: [[364, 272, -1]] },
          c: { lean: -1 + 3 * ha, dy: 1.6 * sh, tilt: -5 - 5 * ha + 1.2 * sh, look: [-12, 0], l: [[459, 274, 1], [478, 222 + 1.6 * sh, 1, .9], ha], r: [[566, 212, 1, .92]] }
        };
      }
    },
    moms: {
      time: 9.2,
      people: {
        a: { x: 142, y: 372, up: 150, out: 45, a: 70, b: 64 },
        b: { x: 342, y: 372, up: 160, out: 45, a: 72, b: 66 },
        c: { x: 540, y: 372, up: 150, out: 45, a: 70, b: 64 }
      },
      pose: function (t) {
        var sip = bump(t, .4, 1.4, 2.4, 3.3);
        var rock = bump(t, 3, 3.5, 6, 6.6) * Math.sin((t - 3) * 2.42), pat = near(t, 3.5, 6, 6);
        var say = bump(t, 5.9, 6.6, 8.2, 9), w = wave(t, 6.5, 8.2, 5);
        return {
          a: { lean: 1 - .6 * sip, tilt: mix(5, -2, sip), look: [mix(13, 6, sip), mix(3, 0, sip)], l: [[121, 324, 1]], r: [[172, 306, -1], [169, 230, -1, .92], sip], held: mix(0, -9, sip) },
          b: { lean: 2.6 * rock, tilt: 4 + 2 * rock, look: [3, 14], own: 1, l: [[322, 326, 1]], r: [[374, 292 - 7 * pat, -1]] },
          c: { lean: -1 + 1.4 * say, tilt: -5 + 3 * say + 1.6 * w, look: [-13, 2], l: [[524, 330, 1]], r: [[558, 331, -1], [622 + 5 * w, 252 + 6 * w, 1], say] }
        };
      },
      after: function (hand, q) { move("mug", hand.a.r, q.a.held); }
    }
  };
  var kit = null, DEG = Math.PI / 180;
  function mix(a, b, k) { return a + (b - a) * k; }
  function ease(k) { k = Math.max(0, Math.min(1, k)); return k * k * k * (k * (6 * k - 15) + 10); }
  function bump(t, a, b, c, d) { return ease((t - a) / (b - a)) * (1 - ease((t - c) / (d - c))); }
  function soft(k) { k = Math.max(0, Math.min(1, k)); return (1 - Math.cos(Math.PI * k)) / 2; }
  function wave(t, a, b, speed) { return t <= a || t >= b ? 0 : Math.sin((t - a) * speed) * Math.min(1, (t - a) * 4, (b - t) * 4); }
  function near(t, a, b, n) { return t <= a || t >= b ? 0 : (1 - Math.cos((t - a) / (b - a) * n * 2 * Math.PI)) / 2; }
  function hop(t, a, d) { var k = (t - a) / d; return k > 0 && k < 1 ? 4 * k * (1 - k) : 0; }
  function dip(t, a, d) { var k = (t - a) / d; return k > 0 && k < 1 ? Math.pow(Math.sin(Math.PI * k), 2) : 0; }
  function n1(v) { return Math.round(v * 100) / 100; }
  function turnAt(x, y, cx, cy, deg) { var c = Math.cos(deg * DEG), s = Math.sin(deg * DEG); x -= cx; y -= cy; return [cx + x * c - y * s, cy + x * s + y * c]; }
  function into(v, low) { while (v < low) v += 360; while (v >= low + 360) v -= 360; return v; }
  function angles(s, h, a, b, side) {
    var dx = h[0] - s[0], dy = h[1] - s[1], d = Math.min(Math.hypot(dx, dy) || .01, (a + b) * .998), to = Math.atan2(dy, dx);
    var k = Math.acos(Math.max(-1, Math.min(1, (a * a + d * d - b * b) / (2 * a * d)))), one = to + side * k;
    var ex = a * Math.cos(one), ey = a * Math.sin(one);
    return [one / DEG, Math.atan2(d * Math.sin(to) - ey, d * Math.cos(to) - ex) / DEG];
  }
  function limb(s, e, h, soft) {
    var u = Math.hypot(e[0] - s[0], e[1] - s[1]) || 1, v = Math.hypot(h[0] - e[0], h[1] - e[1]) || 1;
    return "M" + n1(s[0]) + " " + n1(s[1]) + "L" + n1(e[0] - (e[0] - s[0]) * soft / u) + " " + n1(e[1] - (e[1] - s[1]) * soft / u) +
      "Q" + n1(e[0]) + " " + n1(e[1]) + " " + n1(e[0] + (h[0] - e[0]) * soft / v) + " " + n1(e[1] + (h[1] - e[1]) * soft / v) + "L" + n1(h[0]) + " " + n1(h[1]);
  }
  function between(a, b, k) { return n1(mix(a[0], b[0], k)) + " " + n1(mix(a[1], b[1], k)); }
  function set(name, attr, v) { var el = kit[name]; if (el) el.setAttribute(attr, v); }
  function move(name, at, deg) { set(name, "transform", "translate(" + n1(at[0]) + " " + n1(at[1]) + ") rotate(" + n1(deg || 0) + ")"); }
  function draw(svg, name, t) {
    var cast = CAST[name], q = cast.pose(t), hands = {};
    kit = svg.kit || (svg.kit = Array.prototype.reduce.call(svg.querySelectorAll("[data-p]"), function (o, el) { o[el.getAttribute("data-p")] = el; return o; }, {}));
    Object.keys(cast.people).forEach(function (id) {
      var p = cast.people[id], s = q[id], dy = s.dy || 0, lean = s.lean || 0;
      var body = "translate(0 " + n1(dy) + ") rotate(" + n1(lean) + " " + p.x + " " + p.y + ")", tilt = "rotate(" + n1(s.tilt) + ")";
      ["-body", "-behind", "-top", "-clip"].forEach(function (part) { set(id + part, "transform", body); });
      set(id + "-head", "transform", tilt);
      set(id + "-hair", "transform", tilt);
      set(id + "-face", "transform", "translate(" + n1(s.look[0]) + " " + n1(s.look[1]) + ")");
      hands[id] = {};
      ["l", "r"].forEach(function (side, i) {
        var from = turnAt(p.x + (i ? p.out : -p.out), p.y - p.up, p.x, p.y, lean), arm = s[side], k = arm[2] || 0;
        from[1] += dy;
        function at(place) {
          var f = place[3] || 1, h = s.own ? turnAt(place[0], place[1], p.x, p.y, lean) : place, v = angles(from, h, p.a * f, p.b * f, place[2]);
          return [into(v[0], i ? -180 : 0), into(v[1], i ? 0 : -180), f];
        }
        var one = at(arm[0]), two = k ? at(arm[1]) : one, A = mix(one[0], two[0], k), B = mix(one[1], two[1], k), f = mix(one[2], two[2], k), turn = arm[3];
        if (turn) { A = mix(one[0], turn[0], turn[1]); B = mix(one[1], turn[2], turn[3]); }
        var e = [from[0] + p.a * f * Math.cos(A * DEG), from[1] + p.a * f * Math.sin(A * DEG)], h = [e[0] + p.b * f * Math.cos(B * DEG), e[1] + p.b * f * Math.sin(B * DEG)];
        var name2 = id + "-" + side, w = (kit[name2] ? +kit[name2].getAttribute("stroke-width") : 0) / p.b, wrist = [mix(h[0], e[0], w / 2), mix(h[1], e[1], w / 2)];
        var line = limb(from, e, wrist, p.b * .26);
        set(name2, "d", line);
        set(name2 + "s", "d", line.replace(/^M[^L]*/, "M" + between(from, e, .42)));
        set(name2 + "c", "d", "M" + between(e, h, 1 - w * .34) + "L" + between(e, h, 1));
        set(name2 + "h", "transform", "translate(" + n1(h[0]) + " " + n1(h[1]) + ") rotate(" + n1(B) + ")");
        hands[id][side] = [mix(e[0], h[0], 1 + 8 / p.b), mix(e[1], h[1], 1 + 8 / p.b)];
      });
      if (p.legs) [-1, 1].forEach(function (m, i) {
        var g = p.legs, hip = [p.x + m * g.out, p.y + dy], foot = [p.x + m * (g.out + 1), g.foot + (s.foot || 0)], v = angles(hip, foot, g.a, g.b, -m);
        var knee = [hip[0] + g.a * Math.cos(v[0] * DEG), hip[1] + g.a * Math.sin(v[0] * DEG)], end = [knee[0] + g.b * Math.cos(v[1] * DEG), knee[1] + g.b * Math.sin(v[1] * DEG)];
        set(id + "-g" + i, "d", limb(hip, knee, end, 8));
        set(id + "-b" + i, "transform", "translate(" + n1(end[0]) + " " + n1(end[1]) + ")");
      });
    });
    if (cast.after) cast.after(hands, q);
  }
  $(".scene").forEach(function (svg) {
    var name = svg.getAttribute("data-scene"), run = 0, seen = false;
    draw(svg, name, 0);
    if (still) return;
    function play() {
      if (run) return;
      var from = 0;
      run = requestAnimationFrame(function tick(now) {
        from = from || now;
        var t = (now - from) / 1000;
        if (!seen || t >= CAST[name].time) { draw(svg, name, 0); run = 0; return; }
        draw(svg, name, t);
        run = requestAnimationFrame(tick);
      });
    }
    new IntersectionObserver(function (e) {
      var r = e[e.length - 1];
      if (r.intersectionRatio >= 0.55 && !seen) { seen = true; play(); }
      if (!r.isIntersecting) seen = false;
    }, { threshold: [0, 0.55] }).observe(svg);
    svg.closest(".panel").addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse" && seen) play(); });
  });

  var choices = document.querySelector(".choices"), tbs = $(".tb", choices);
  var box = document.getElementById("people-box"), list = document.getElementById("people"), people = $("li", list);
  var search = document.getElementById("p-search"), none = document.querySelector(".none");
  var moreBtn = document.getElementById("show-all"), tail = [moreBtn], filter = "all", all = false, sizing = 0;
  var shown = function (el) { return !!el.offsetParent; };
  function fold(s) { return s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase(); }
  function fits(p) {
    return (filter === "all" || p.dataset.g.split(" ").indexOf(filter) > -1) && fold(p.querySelector(".p-name").textContent).indexOf(fold(search.value.trim())) > -1;
  }
  function few() { var c = getComputedStyle(list).gridTemplateColumns.split(" ").length; return c < 4 ? c * 4 : c * 3; }
  function sort() {
    var n = 0, max = all || search.value.trim() ? 99 : few();
    people.forEach(function (p) { var hit = fits(p); if (hit) n++; p.hidden = !hit || n > max; });
    moreBtn.parentNode.hidden = n <= max;
    moreBtn.textContent = "Show all " + n;
    none.hidden = n > 0;
  }
  function rearrange(change) {
    var before = new Map(), from = box.offsetHeight, home = box.getBoundingClientRect();
    var all3 = people.concat(tail);
    all3.forEach(function (p) { if (shown(p)) before.set(p, p.getBoundingClientRect()); });
    $(".gone", box).forEach(function (g) { g.remove(); });
    clearTimeout(sizing);
    box.style.height = box.style.transition = "";
    root.style.overflowAnchor = "none";
    change();
    if (!still) {
      var to = box.offsetHeight, c = 0;
      all3.forEach(function (p) {
        var a = before.get(p), b;
        p.classList.remove("enter", "wait");
        if (!shown(p)) {
          if (!a) return;
          var g = p.cloneNode(true);
          g.hidden = false;
          g.classList.add("gone");
          g.setAttribute("aria-hidden", "true");
          g.inert = true;
          g.style.cssText = "left:" + (a.left - home.left) + "px;top:" + (a.top - home.top) + "px;width:" + a.width + "px;list-style:none";
          box.appendChild(g);
          g.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: "scale(.94)" }], { duration: 240, easing: "ease-out", fill: "forwards" }).onfinish = function () { g.remove(); };
          return;
        }
        b = p.getBoundingClientRect();
        if (a) {
          if (Math.abs(a.left - b.left) > 1 || Math.abs(a.top - b.top) > 1)
            p.animate([{ transform: "translate(" + (a.left - b.left) + "px," + (a.top - b.top) + "px)" }, { transform: "none" }], { duration: 620, easing: "cubic-bezier(.62,0,.18,1)" });
        } else if (p.matches("li")) {
          p.style.setProperty("--c", Math.min(c++, 11));
          void p.offsetWidth;
          p.classList.add("enter");
        }
      });
      box.style.height = from + "px";
      box.style.overflow = "clip";
      box.style.overflowClipMargin = "12px";
      void box.offsetHeight;
      box.style.transition = "height .62s cubic-bezier(.62,0,.18,1)";
      box.style.height = to + "px";
      sizing = setTimeout(function () { box.style.height = box.style.transition = box.style.overflow = ""; }, 660);
    }
    setTimeout(function () { root.style.overflowAnchor = ""; }, 720);
  }
  var chosen = document.createElement("span");
  chosen.className = "pill";
  chosen.setAttribute("aria-hidden", "true");
  choices.appendChild(chosen);
  function put(b, jump) {
    if (jump) chosen.classList.add("jump");
    chosen.style.width = b.offsetWidth + "px";
    chosen.style.height = b.offsetHeight + "px";
    chosen.style.transform = "translate(" + b.offsetLeft + "px," + b.offsetTop + "px)";
    if (jump) { void chosen.offsetWidth; chosen.classList.remove("jump"); }
  }
  function settle() { put(choices.querySelector('[aria-pressed="true"]'), true); }
  settle();
  window.addEventListener("resize", settle);
  if (document.fonts) document.fonts.ready.then(settle);
  tbs.forEach(function (b) {
    b.addEventListener("click", function () {
      if (filter === b.dataset.f) return;
      filter = b.dataset.f;
      all = false;
      tbs.forEach(function (o) { o.setAttribute("aria-pressed", o === b); });
      put(b);
      rearrange(sort);
    });
  });
  search.addEventListener("input", function () { rearrange(sort); });
  moreBtn.addEventListener("click", function () {
    var next = people.filter(function (p) { return !shown(p) && fits(p); })[0], y = window.scrollY;
    all = true;
    rearrange(sort);
    if (next) next.querySelector(".p-open").focus({ preventScroll: true });
    if (window.scrollY !== y) scrollTo({ top: y, behavior: "instant" });
  });
  var cols = few();
  window.addEventListener("resize", function () { if (few() !== cols) { cols = few(); sort(); } });
  sort();

  if (!still && "IntersectionObserver" in window) {
    var rows = new IntersectionObserver(function (list) {
      var c = 0;
      list.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.style.setProperty("--c", c++ % 6);
        e.target.classList.remove("wait");
        e.target.classList.add("enter");
        rows.unobserve(e.target);
      });
    }, { rootMargin: "0px 0px -6% 0px" });
    people.forEach(function (p) { if (p.getBoundingClientRect().top > innerHeight) { p.classList.add("wait"); rows.observe(p); } });
  }

  var dlg = document.getElementById("bio"), opener = null;
  function openBio(li, from) {
    var t = li.querySelector("template"), ph = dlg.querySelector(".bio-photo"), body = dlg.querySelector(".bio-body"), img = new Image();
    opener = from;
    dlg.querySelector("#bio-name").textContent = li.querySelector(".p-name").textContent;
    dlg.querySelector(".bio-cred").innerHTML = t.dataset.sub;
    ph.innerHTML = body.innerHTML = "";
    img.src = t.dataset.photo;
    img.alt = "";
    ph.appendChild(img);
    body.appendChild(t.content.cloneNode(true));
    dlg.showModal();
    dlg.scrollTop = 0;
  }
  people.forEach(function (p) { p.querySelector(".p-open").addEventListener("click", function () { openBio(p, this); }); });
  document.getElementById("am-more").addEventListener("click", function () {
    openBio(document.querySelector('.p-open[data-id="' + this.dataset.open + '"]').parentNode, this);
  });
  dlg.querySelector(".bio-close").addEventListener("click", function () { dlg.close(); });
  dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener("close", function () { if (opener) opener.focus({ preventScroll: true }); });

  var map = document.getElementById("office-map"), dir = document.getElementById("directions"), picks = $(".map-pick");
  var marker = document.querySelector(".marker"), frame = document.querySelector(".ct-map"), loading = 0;
  map.addEventListener("load", function () { clearTimeout(loading); frame.classList.remove("load"); });
  function markAt() {
    var on = document.querySelector('.map-pick[aria-pressed="true"]').closest("li");
    marker.style.width = on.offsetWidth + "px";
    marker.style.height = on.offsetHeight + "px";
    marker.style.transform = "translate(" + on.offsetLeft + "px," + on.offsetTop + "px)";
  }
  picks.forEach(function (b) {
    b.addEventListener("click", function () {
      if (b.getAttribute("aria-pressed") === "true") return;
      frame.classList.add("load");
      clearTimeout(loading);
      loading = setTimeout(function () { frame.classList.remove("load"); }, 2500);
      map.src = "https://www.google.com/maps?q=" + b.dataset.q + "&z=15&output=embed";
      map.title = b.dataset.title;
      dir.href = "https://www.google.com/maps/search/?api=1&query=" + b.dataset.q;
      dir.setAttribute("aria-label", b.dataset.to);
      picks.forEach(function (o) {
        var word = o === b ? "Shown on map" : "Show on map";
        o.setAttribute("aria-pressed", o === b);
        o.querySelector(".mp-label").textContent = word;
        o.setAttribute("aria-label", o.getAttribute("aria-label").replace(/^[^,]+/, word));
      });
      markAt();
    });
  });
  new ResizeObserver(markAt).observe(document.querySelector(".addr"));

  function bad(f) { return f.type === "checkbox" ? !f.checked : !f.value.trim() || (f.type === "email" && !/^\S+@\S+\.\S+$/.test(f.value)); }
  [[".contact-form", ".send-note", "This form is a design concept and does not send messages.", "Please fill in the highlighted fields."],
   [".signup", ".form-note", "This form is a design concept, so nothing was sent.", "Please enter a valid email address."]].forEach(function (c) {
    var form = document.querySelector(c[0]), note = form.querySelector(c[1]);
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var first = null;
      $("[required]", form).forEach(function (f) { f.setAttribute("aria-invalid", bad(f)); if (bad(f) && !first) first = f; });
      note.textContent = first ? c[3] : c[2];
      if (first) first.focus();
    });
    form.addEventListener("input", function (e) { note.textContent = ""; e.target.removeAttribute("aria-invalid"); });
  });

  (function (els) {
    var asked = false, rest = 0;
    function look(stopped) {
      asked = false;
      var high = innerHeight, bottom = window.scrollY + high >= root.scrollHeight - 4;
      els.forEach(function (el) {
        if (el.classList.contains("in")) return;
        var r = el.getBoundingClientRect(), seen = Math.min(high, r.bottom) - Math.max(0, r.top);
        if (!r.height || seen <= 0) return;
        if (seen / Math.min(r.height, high * 0.8) >= (stopped ? 0.15 : innerWidth <= 760 ? 0.25 : 0.42) || bottom) el.classList.add("in");
      });
    }
    function ask() {
      if (!asked) { asked = true; requestAnimationFrame(function () { look(false); }); }
      clearTimeout(rest);
      rest = setTimeout(function () { look(true); }, 350);
    }
    window.addEventListener("scroll", ask, { passive: true });
    window.addEventListener("resize", ask);
    new ResizeObserver(ask).observe(document.body);
    var gone = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        var r = e.boundingClientRect;
        if (still || e.isIntersecting || !r.height) return;
        if (r.top >= innerHeight || (r.bottom <= 0 && e.target.hasAttribute("data-both"))) e.target.classList.remove("in");
      });
    }, { rootMargin: "40px 0px 40px 0px" });
    els.forEach(function (el) { gone.observe(el); });
    ask();
  })($("[data-seen]"));

  new IntersectionObserver(function (e) { root.classList.toggle("at-end", e[0].isIntersecting); }).observe(document.querySelector(".foot-base"));
})();
