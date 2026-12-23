(function () {
  var root = document.documentElement;
  var still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var $ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  new IntersectionObserver(function (e) {
    root.classList.toggle("is-stuck", !e[0].isIntersecting && e[0].boundingClientRect.top < 0);
  }).observe(document.querySelector(".top-mark"));

  var last = window.scrollY;
  window.addEventListener("scroll", function () {
    var y = Math.max(0, window.scrollY);
    if (Math.abs(y - last) < 6) return;
    root.classList.toggle("is-down", y > last && y > 120);
    last = y;
  }, { passive: true });

  var btn = document.querySelector(".menu-btn");
  var word = document.querySelector(".menu-word");
  var menu = document.getElementById("menu");
  var main = document.querySelector("main");
  var foot = document.querySelector(".site-footer");
  function setMenu(open) {
    root.classList.toggle("menu-open", open);
    btn.setAttribute("aria-expanded", open);
    word.textContent = open ? "Close" : "Menu";
    menu.inert = !open;
    main.inert = foot.inert = open;
    document.querySelector(".bar-nav").inert = open;
  }
  btn.addEventListener("click", function () { setMenu(!root.classList.contains("menu-open")); });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && root.classList.contains("menu-open")) { setMenu(false); btn.focus(); }
  });

  $(".treat li, .treat-more").forEach(function (el, i) { el.style.setProperty("--n", i); });
  $(".tiles .tile").forEach(function (el, i) { el.style.setProperty("--col", (i + 1) % 3); });
  $(".prices .tile").forEach(function (el, i) { el.style.setProperty("--col", i); });
  $(".wall .person").forEach(function (el, i) { el.style.setProperty("--col", i % 8); });
  $(".leads .person").forEach(function (el, i) { el.style.setProperty("--col", i * 2.4); });

  var both = ".tile, .person, .leaves, .flag, .pics, .emp-photo, .crowd";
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
      });
    }, { rootMargin: "110px 0px 110px 0px" });
    els.forEach(function (el) { gone.observe(el); });
    ask();
  }

  $(".tile").forEach(function (tile) {
    if (still || !tile.querySelector(".scene")) return;
    var ready = false;
    function play() {
      if (!ready || tile.classList.contains("move")) return;
      tile.classList.add("move");
      setTimeout(function () { tile.classList.remove("move"); }, 2400);
    }
    tile.addEventListener("arrived", function () { setTimeout(function () { ready = true; play(); }, 1200); });
    tile.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") play(); });
  });
  $(".rise").forEach(function (g) { Array.prototype.forEach.call(g.children, function (el, i) { el.style.setProperty("--n", i); }); });
  arrivals($("[data-seen]"));

  var crowd = document.querySelector(".crowd"), folk = [];
  $(".c", crowd).forEach(function (c) { folk[+c.dataset.i] = c; });
  if (crowd && !still) {
    var rounds = [[5, 8, 1, 10, 12], [6, 3, 9, 0], [2, 4, 7, 11]], turn = 0, lastRound = 0, lastOne = -1;
    var greet = (function () {
    var arm = crowd.querySelector(".arm"), hand = crowd.querySelector(".hand"), seam = crowd.querySelector(".seam");
    var rest = [arm.getAttribute("d"), hand.getAttribute("transform")], start = rest[0].match(/[\d.]+/g).map(Number);
    var soft = function (v) { v = Math.max(0, Math.min(1, v)); return v * v * v * (v * (v * 6 - 15) + 10); };
    var pose = function (up, fold, swing) {
      var mix = function (a, b, k) { return a + (b - a) * k; };
      var elbow = mix(158, 118, up), end = elbow + mix(130, 58, Math.max(up, fold)), step = 3, x = start[0], y = start[1], a = 0, d = "M" + x + " " + y;
      var upper = mix(90, -40, up), lower = mix(90, -88 + swing, fold);
      for (var s = 0; s < end; s += step) {
        a = mix(Math.min(90, s / 91.1 * 90), mix(10, -40, soft((s - 26) / 44)), up);
        a += (lower - upper) * soft((s - elbow + 20) / 40);
        x += Math.cos(a * Math.PI / 180) * step; y += Math.sin(a * Math.PI / 180) * step;
        d += "L" + x.toFixed(1) + " " + y.toFixed(1);
      }
      arm.setAttribute("d", d);
      hand.setAttribute("transform", "translate(" + x.toFixed(1) + " " + y.toFixed(1) + ") rotate(" + a.toFixed(1) + ")");
      seam.style.opacity = 1 - Math.min(1, Math.max(up, fold) * 7);
    };
    var wave = crowd.wave = function (t) {
      if (t >= 2600) { arm.setAttribute("d", rest[0]); hand.setAttribute("transform", rest[1]); seam.style.opacity = ""; return; }
      var up = soft((t - 120) / 640) * (1 - soft((t - 1840) / 560)), fold = soft(t / 500) * (1 - soft((t - 1960) / 640));
      pose(up, fold, 20 * Math.sin((t - 560) / 400 * Math.PI) * soft((t - 480) / 260) * (1 - soft((t - 1800) / 300)));
    };
    return function () {
      var from = performance.now();
      requestAnimationFrame(function go(now) { var t = Math.max(0, now - from); wave(t); if (t < 2600) requestAnimationFrame(go); });
    };
    })();
    var act = function (i, wait) {
      setTimeout(function () {
        var c = folk[i];
        if (!c || c.classList.contains("act")) return;
        c.classList.add("act");
        if (c.dataset.do === "wave") greet();
        setTimeout(function () { c.classList.remove("act"); }, 2650);
      }, wait || 0);
    };
    var see = function (i, way) {
      if (!folk[i]) return;
      folk[i].classList.add(way);
      setTimeout(function () { folk[i].classList.remove(way); }, 1700);
    };
    var round = function () {
      lastRound = performance.now();
      rounds[turn].forEach(function (i, k) { act(i, k * 190); });
      turn = (turn + 1) % rounds.length;
    };
    crowd.addEventListener("arrived", function () {
      turn = 0;
      [1300, 3500, 5700].forEach(function (t) { setTimeout(function () { if (crowd.classList.contains("in")) round(); }, t); });
    });
    var under = function (e) {
      if (!crowd.classList.contains("in")) return;
      var m = folk[0].ownerSVGElement.getScreenCTM(), x = (e.clientX - m.e) / m.a, best = 0;
      folk.forEach(function (c, i) { if (Math.abs(c.dataset.x - x) < Math.abs(folk[best].dataset.x - x)) best = i; });
      if (best !== lastOne || e.type === "pointerdown") { lastOne = best; act(best); see(best - 1, "see-right"); see(best + 1, "see-left"); }
      if (performance.now() - lastRound > 2300) round();
    };
    crowd.addEventListener("pointermove", function (e) { if (e.pointerType === "mouse") under(e); });
    crowd.addEventListener("pointerdown", under);
    crowd.addEventListener("pointerleave", function () { lastOne = -1; });
  }

  $("[data-lines]").forEach(function (p) {
    if (still) return;
    var plain = p.textContent;
    function split() {
      p.innerHTML = plain.split(" ").map(function (w) { return "<span>" + w + "</span>"; }).join(" ");
      var lines = [], top = null;
      $("span", p).forEach(function (s) {
        if (top === null || Math.abs(s.offsetTop - top) > 4) { lines.push([]); top = s.offsetTop; }
        lines[lines.length - 1].push(s.textContent);
      });
      p.setAttribute("aria-label", plain);
      p.innerHTML = lines.map(function (l, i) {
        return '<span class="line" aria-hidden="true"><span style="--n:' + i + '">' + l.join(" ") + "</span></span>";
      }).join("");
    }
    function restore() { p.textContent = plain; p.removeAttribute("aria-label"); p.classList.remove("lines-in"); }
    (document.fonts ? document.fonts.ready : Promise.resolve()).then(function () {
      var ready = true;
      split();
      new IntersectionObserver(function (e) {
        if (!e[0].isIntersecting || !ready) return;
        ready = false;
        p.classList.add("lines-in");
        setTimeout(restore, 1800);
      }, { rootMargin: "0px 0px -16% 0px" }).observe(p);
      new IntersectionObserver(function (e) {
        if (e[0].isIntersecting || ready || p.classList.contains("lines-in") || e[0].boundingClientRect.top < innerHeight / 2) return;
        ready = true;
        split();
      }, { rootMargin: "110px" }).observe(p);
      addEventListener("resize", function () { if (ready) split(); });
    });
  });

  var tile = document.querySelector(".lang-tile");
  if (tile && !still) {
    var words = $("span", tile), at = 0, timer = null;
    var next = function () {
      var old = words[at];
      at = (at + 1) % words.length;
      words.forEach(function (w) { if (w !== old) w.className = ""; });
      old.className = "is-off";
      words[at].className = "is-on";
      tile.dataset.c = at;
    };
    new IntersectionObserver(function (e) {
      clearInterval(timer);
      if (e[0].isIntersecting) timer = setInterval(next, 1900);
    }, { threshold: 0.4 }).observe(tile);
  }

  var row = document.querySelector(".pic-row"), pics = $(".pic", row), count = pics.length;
  var phone = matchMedia("(max-width:820px)"), at = phone.matches ? 0 : 1, goal = at, speed = 0, last = 0, frame = 0, step = 1, hold = null, dragged = false, rest = 0;
  function away(i, from) { var d = ((i - from) % count + count) % count; return d >= count / 2 ? d - count : d; }
  function place() {
    pics.forEach(function (li, i) {
      var p = away(i, at), far = Math.abs(p), drop = Math.pow(far, 1.85) * step * (phone.matches ? 0.075 : 0.078);
      li.style.transform = "translate3d(" + (p * step).toFixed(2) + "px," + drop.toFixed(2) + "px,0) rotate(" + (p * 4.5).toFixed(3) + "deg)";
      li.style.opacity = Math.max(0, Math.min(1, 2 - far)).toFixed(3);
    });
  }
  function measure() { step = pics[0].offsetWidth + parseFloat(getComputedStyle(row).scrollMarginLeft); place(); }
  function tick(now) {
    var dt = Math.min(0.032, (now - last) / 1000 || 0.016);
    last = now;
    for (var k = 0; k < 4; k++) {
      speed += ((goal - at) * 120 - speed * 21) * dt / 4;
      at += speed * dt / 4;
    }
    if (Math.abs(goal - at) < 0.0006 && Math.abs(speed) < 0.004) { at = goal; speed = 0; frame = 0; place(); return; }
    place();
    frame = requestAnimationFrame(tick);
  }
  function go(to) {
    goal = to;
    if (still) { at = to; place(); return; }
    if (!frame) { last = performance.now(); frame = requestAnimationFrame(tick); }
  }
  function stop() { cancelAnimationFrame(frame); frame = 0; speed = 0; }
  $(".row-btn").forEach(function (b) { b.addEventListener("click", function () { go(Math.round(goal) + +b.dataset.step); }); });
  row.addEventListener("dragstart", function (e) { e.preventDefault(); });
  row.addEventListener("pointerdown", function (e) {
    if (e.button || !e.isPrimary) return;
    dragged = false;
    hold = { id: e.pointerId, x: e.clientX, at: at, on: false, trail: [] };
  });
  row.addEventListener("pointermove", function (e) {
    if (!hold || e.pointerId !== hold.id) return;
    if (e.pointerType === "mouse" && !(e.buttons & 1)) { release(); return; }
    if (!hold.on) {
      if (Math.abs(e.clientX - hold.x) < 5) return;
      stop();
      hold.on = dragged = true;
      hold.x = e.clientX;
      hold.at = at;
      row.classList.add("drag");
      row.setPointerCapture(e.pointerId);
    }
    at = hold.at - (e.clientX - hold.x) / step;
    hold.trail.push({ t: e.timeStamp, at: at });
    while (hold.trail.length > 2 && e.timeStamp - hold.trail[0].t > 90) hold.trail.shift();
    if (!frame) frame = requestAnimationFrame(function () { frame = 0; place(); });
  });
  function release(e) {
    if (!hold || (e && e.pointerId !== hold.id)) return;
    var h = hold, a = h.trail[0], z = h.trail[h.trail.length - 1];
    hold = null;
    if (!h.on) return;
    row.classList.remove("drag");
    stop();
    if (e && z.t > a.t && e.timeStamp - z.t < 80) speed = Math.max(-7, Math.min(7, (z.at - a.at) / (z.t - a.t) * 1000));
    go(Math.round(at + speed * 0.16));
  }
  row.addEventListener("pointerup", release);
  row.addEventListener("pointercancel", release);
  row.addEventListener("click", function (e) { if (dragged && e.detail) { e.preventDefault(); dragged = false; } }, true);
  row.addEventListener("wheel", function (e) {
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY) || e.ctrlKey) return;
    e.preventDefault();
    stop();
    at += e.deltaX / step;
    place();
    clearTimeout(rest);
    rest = setTimeout(function () { go(Math.round(at)); }, 90);
  }, { passive: false });
  pics.forEach(function (li, i) {
    li.addEventListener("focusin", function (e) {
      var d = away(i, goal);
      if (e.target.matches(":focus-visible") && Math.abs(d) > (phone.matches ? 0 : 1)) go(goal + d);
    });
  });
  new ResizeObserver(measure).observe(row);

  var people = $(".person"), status = document.querySelector(".filter-status");
  var wall = document.querySelector(".wall"), tidy = null;
  var small = matchMedia("(max-width:640px)"), first = 12, opened = false, more = document.querySelector(".wall-more");
  function tail() { return more.hidden ? 0 : more.offsetHeight + parseFloat(getComputedStyle(more).marginTop); }
  function fits(p, v) { return v === "all" || p.dataset.groups.split(" ").indexOf(v) > -1; }
  function filter(v, moving) {
    if (tidy) tidy();
    var team = $(".person", wall), from = wall.offsetHeight + tail();
    var spot = team.map(function (p) { return p.hidden ? null : { x: p.offsetLeft, y: p.offsetTop, w: p.offsetWidth }; });
    root.style.overflowAnchor = "none";
    var short = small.matches && !opened && v === "all";
    more.hidden = !short;
    team.forEach(function (p, i) { p.hidden = !fits(p, v) || (short && i >= first); if (moving) p.classList.add("in"); });
    $(".lead-person").forEach(function (p) { var out = !fits(p, v); p.classList.toggle("dim", out); p.querySelector("button").disabled = out; });
    var n = people.filter(function (p) { return fits(p, v); }).length;
    if (short) n -= team.length - first;
    status.textContent = v === "all" && !short ? "Showing all " + people.length + " clinicians." : "Showing " + n + " of " + people.length + " clinicians.";
    if (!moving || still) { root.style.overflowAnchor = ""; return; }
    from -= tail();
    var to = wall.offsetHeight, ease = "cubic-bezier(.23,1,.32,1)", runs = [];
    var now = team.map(function (p) { return { x: p.offsetLeft, y: p.offsetTop }; });
    team.forEach(function (p, i) {
      var was = spot[i];
      if (p.hidden && was) {
        p.classList.add("leaving");
        p.style.cssText += ";left:" + was.x + "px;top:" + was.y + "px;width:" + was.w + "px";
        runs.push(p.animate([{ opacity: 1 }, { opacity: 0, transform: "scale(.92)" }], { duration: 220, fill: "forwards" }));
      } else if (!p.hidden && was) {
        runs.push(p.animate([{ transform: "translate(" + (was.x - now[i].x) + "px," + (was.y - now[i].y) + "px)" }, { transform: "none" }], { duration: 650, easing: ease }));
      } else if (!p.hidden) {
        runs.push(p.animate([{ opacity: 0, transform: "translateY(26px) scale(.94)" }, { opacity: 1, transform: "none" }], { duration: 520, delay: 90 + (i % 8) * 28, easing: ease, fill: "backwards" }));
      }
    });
    var grow = wall.animate([{ height: from + "px" }, { height: to + "px" }], { duration: 800, easing: "cubic-bezier(.4,0,.2,1)" });
    runs.push(grow);
    var mine = tidy = function () {
      tidy = null;
      runs.forEach(function (a) { a.onfinish = null; a.cancel(); });
      team.forEach(function (p) { p.classList.remove("leaving"); p.style.left = p.style.top = p.style.width = ""; });
      root.style.overflowAnchor = "";
    };
    grow.onfinish = function () { setTimeout(function () { if (tidy === mine) mine(); }, 260); };
  }
  $(".chips input").forEach(function (r) {
    r.addEventListener("change", function () { filter(r.value, true); });
    if (r.checked) filter(r.value);
  });
  more.querySelector("button").addEventListener("click", function () {
    opened = true;
    filter("all", true);
    $(".person button", wall)[first].focus({ preventScroll: true });
  });
  small.addEventListener("change", function () { filter(document.querySelector(".chips input:checked").value); });
  var bio = document.getElementById("bio"), opener = null;
  people.forEach(function (p) {
    p.querySelector("button").addEventListener("click", function () {
      opener = this;
      bio.querySelector("h2").textContent = p.querySelector(".name").textContent;
      bio.querySelector(".bio-cred").textContent = p.querySelector(".cred").textContent + ", " + p.querySelector(".role").textContent;
      bio.querySelector(".bio-face").replaceChildren(p.querySelector(".face").cloneNode(true));
      bio.querySelector(".bio-body").replaceChildren(p.querySelector("template").content.cloneNode(true));
      bio.showModal();
      bio.scrollTop = 0;
    });
  });
  bio.querySelector(".bio-close").addEventListener("click", function () { bio.close(); });
  bio.addEventListener("click", function (e) { if (e.target === bio) bio.close(); });
  bio.addEventListener("close", function () { if (opener) opener.focus(); });

  var form = document.getElementById("contact-form");
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var ok = true;
    $("[required]", form).forEach(function (f) {
      var bad = !f.value.trim() || (f.type === "email" && !/^\S+@\S+\.\S+$/.test(f.value));
      f.setAttribute("aria-invalid", bad);
      document.getElementById(f.id + "-error").hidden = !bad;
      if (bad && ok) { f.focus(); ok = false; }
    });
    document.getElementById("form-note").textContent = ok ? "This form is a design concept and does not send messages." : "";
  });
})();
