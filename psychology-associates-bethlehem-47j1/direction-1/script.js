(function () {
  var root = document.documentElement;
  var still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var $ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var one = function (s, c) { return (c || document).querySelector(s); };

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

  var nav = one(".nav"), back = one(".dd-back", nav), dds = $(".dd", nav), now = null, wait = 0, hoverAt = 0;
  var fine = matchMedia("(hover:hover) and (pointer:fine)");
  function place(dd) {
    var b = one(".dd-btn", dd), p = one(".dd-panel", dd);
    var n = nav.getBoundingClientRect(), r = b.getBoundingClientRect(), w = p.offsetWidth, h = p.offsetHeight;
    var x = r.left + r.width / 2 - w / 2;
    x = Math.max(16, Math.min(root.clientWidth - 16 - w, x)) - n.left;
    p.style.left = x + "px";
    back.style.width = w + "px";
    back.style.height = h + "px";
    back.style.transform = "translateX(" + x + "px)";
  }
  $(".dd", nav).forEach(function (d) { d.style.position = "static"; });
  function show(dd) {
    clearTimeout(wait);
    if (now === dd) return;
    back.classList.toggle("fresh", !now);
    var way = now ? (dds.indexOf(dd) > dds.indexOf(now) ? 18 : -18) : 0;
    dds.forEach(function (d) {
      if (d === dd) one(".dd-panel", d).style.setProperty("--from", way + "px");
      one(".dd-btn", d).setAttribute("aria-expanded", d === dd);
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
    one(".dd-btn", now).setAttribute("aria-expanded", "false");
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
    one(".dd-btn", dd).addEventListener("click", function (e) {
      if (now === dd && !(e.detail && fine.matches && Date.now() - hoverAt < 600)) shut(); else show(dd);
    });
    dd.addEventListener("focusout", function (e) { if (now === dd && e.relatedTarget && !dd.contains(e.relatedTarget)) shut(); });
  });
  nav.addEventListener("click", function (e) { if (e.target.closest("a")) shut(); });
  document.addEventListener("click", function (e) { if (!nav.contains(e.target)) shut(); });
  window.addEventListener("resize", shut);

  var btn = one(".menu-btn"), word = one(".menu-word"), menu = one("#menu"), main = one("main"), foot = one(".foot");
  function setMenu(open) {
    root.classList.toggle("menu-open", open);
    menu.toggleAttribute("data-open", open);
    btn.setAttribute("aria-expanded", open);
    word.textContent = open ? "Close" : "Menu";
    menu.inert = !open;
    main.inert = foot.inert = open;
    if (open) {
      menu.scrollTop = 0;
      $(".m-name", menu).forEach(function (n) { n.setAttribute("aria-expanded", "false"); });
      $(".m-sub", menu).forEach(function (n) { n.classList.remove("open"); });
    }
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
    if (now) { var b = one(".dd-btn", now); if (now.contains(document.activeElement)) b.focus(); shut(); }
  });
  matchMedia("(min-width:1001px)").addEventListener("change", function (m) { if (m.matches) setMenu(false); });

  (function (rs) {
    if (!rs) return;
    var svg = one(".thread", rs), path = one("path", svg), ball = one(".ball", rs), list = one(".words", rs), items = $("li", list);
    var long = 0, marks = [], wide = [], top = 0, foot = 0, now = -1, goal = 1, running = false, before = 0;
    function lay() {
      var box = rs.getBoundingClientRect(), slim = innerWidth <= 760, d = "", rows = [], x, y;
      if (slim) { ball.style.top = list.offsetTop + 34 + "px"; }
      var bx, keep = ball.style.transform;
      ball.style.transform = "none";
      var b = ball.getBoundingClientRect();
      ball.style.transform = keep;
      bx = b.left - box.left + b.width / 2; var by = b.top - box.top + b.height * 0.975;
      var at = items.map(function (li) { var r = li.getBoundingClientRect(); return { x: r.left - box.left + r.width / 2, y: r.top - box.top + r.height / 2, w: r.width / 2 }; });
      items.forEach(function (li, i) {
        var row = rows[rows.length - 1];
        if (!row || Math.abs(li.offsetTop - row.t) > 6) rows.push(row = { t: li.offsetTop, p: [] });
        row.p.push(at[i]);
      });
      function to(nx, ny) { var m = (nx - x) * 0.5; d += "C" + (x + m) + " " + y + " " + (nx - m) + " " + ny + " " + nx + " " + ny; x = nx; y = ny; }
      function turn(ny, way) { var k = Math.abs(ny - y) * 0.66 * way; d += "C" + (x + k) + " " + y + " " + (x + k) + " " + ny + " " + x + " " + ny; y = ny; }
      d = "M" + bx + " " + by; x = bx; y = by;
      if (slim) {
        at.forEach(function (p) { var m = (p.y - y) * 0.55; d += "C" + x + " " + (y + m) + " " + p.x + " " + (p.y - m) + " " + p.x + " " + p.y; x = p.x; y = p.y; });
      } else {
        var side = parseFloat(getComputedStyle(rs).paddingLeft), gap = rows.length > 1 ? rows[1].t - rows[0].t : 110;
        var left = side + gap * 0.28, right = box.width - side - gap * 0.28;
        to(bx - (bx - left) * 0.42, by - 16); to(left + 30, by + 6);
        rows.forEach(function (row, i) {
          var east = i % 2 === 0, go = east ? row.p : row.p.slice().reverse();
          turn(go[0].y, east ? -1 : 1);
          go.forEach(function (p) { to(p.x, p.y); });
          if (i < rows.length - 1) to(east ? right - 30 : left + 30, y);
        });
      }
      path.setAttribute("d", d);
      long = path.getTotalLength();
      marks = at.map(function () { return long; });
      wide = at.map(function (p) { return slim ? 40 : p.w; });
      var near = at.map(function () { return 1e9; });
      for (var s = 0; s <= long; s += 6) {
        var q = path.getPointAtLength(s);
        at.forEach(function (p, i) { var e = Math.hypot(p.x - q.x, p.y - q.y); if (e < near[i]) { near[i] = e; marks[i] = s; } });
      }
      path.style.strokeDasharray = long + " " + (long + 20);
      top = by; foot = at[at.length - 1].y;
      aim(); if (now < 0 || still) now = goal;
      draw();
    }
    function aim() {
      if (still) { goal = 1; return; }
      var high = innerHeight, t = rs.getBoundingClientRect().top;
      goal = Math.max(0, Math.min(1, (high * 0.92 - (t + top)) / (foot - top + high * 0.1)));
    }
    function draw() {
      var out = long * now;
      path.style.strokeDashoffset = long - out;
      path.style.visibility = out < 2 ? "hidden" : "";
      ball.style.transform = "scale(" + (1 - 0.42 * now) + ")";
      ball.firstElementChild.nextElementSibling.style.transform = "rotate(" + -430 * now + "deg)";
      items.forEach(function (li, i) {
        var v = still ? 1 : Math.max(0, Math.min(1, (out - marks[i] + wide[i] + 150) / 140));
        li.style.opacity = v; li.style.scale = 0.9 + 0.1 * v;
      });
    }
    function step(t) {
      var d = Math.min(50, t - before || 16); before = t;
      now += (goal - now) * (1 - Math.exp(-d / 260));
      if (Math.abs(goal - now) < 0.0006) now = goal;
      draw();
      if (now !== goal) requestAnimationFrame(step); else running = false;
    }
    function go() { aim(); if (!running && now !== goal) { running = true; before = performance.now(); requestAnimationFrame(step); } }
    lay();
    window.addEventListener("scroll", go, { passive: true });
    new ResizeObserver(lay).observe(list);
    if (document.fonts) document.fonts.ready.then(lay);
  })(one(".rs"));

  if (!still) $(".tile").forEach(function (t) {
    var until = 0;
    t.addEventListener("pointerenter", function (e) {
      if (e.pointerType !== "mouse" || !t.closest(".in") || Date.now() < until) return;
      until = Date.now() + 4600;
      t.style.setProperty("--k", "0");
      t.classList.add("reset");
      void t.getBoundingClientRect();
      t.classList.remove("reset");
    });
  });

  var dlg = one("#bio"), opener = null;
  $(".person").forEach(function (p) {
    one(".p-open", p).addEventListener("click", function () {
      var face = one(".p-photo", p).cloneNode(true), img = one("img", face);
      opener = this;
      if (img) { img.removeAttribute("loading"); img.alt = ""; }
      one("#bio-name").textContent = one(".p-name", p).textContent;
      one(".bio-cred", dlg).innerHTML = one(".p-role", p).innerHTML;
      one(".bio-photo", dlg).replaceChildren(face);
      one(".bio-body", dlg).replaceChildren(one("template", p).content.cloneNode(true));
      dlg.showModal();
      dlg.scrollTop = 0;
    });
  });
  one(".bio-close", dlg).addEventListener("click", function () { dlg.close(); });
  dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener("close", function () { if (opener) opener.focus({ preventScroll: true }); });

  var form = one(".ct-form"), note = one(".send-note", form);
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var ok = true;
    $("[required]", form).forEach(function (f) {
      var no = !f.value.trim() || (f.type === "email" && !/^\S+@\S+\.\S+$/.test(f.value));
      f.setAttribute("aria-invalid", no);
      if (no && ok) { f.focus(); ok = false; }
    });
    note.textContent = ok ? "This form is a design concept and does not send messages." : "Please fill in the highlighted fields.";
  });
  form.addEventListener("input", function (e) { note.textContent = ""; e.target.removeAttribute("aria-invalid"); });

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

  (function (trunk) {
    if (!trunk || still) return;
    var wood = [].slice.call(trunk.querySelectorAll(".limb")), leaves = [].slice.call(trunk.querySelectorAll(".lf"));
    var full = Math.max.apply(null, wood.map(function (p) { return +p.dataset.t; })) + 0.17;
    var limbs = wood.map(function (p) { return [p, +p.dataset.t / full * 0.84, 0.17 / full]; });
    var green = leaves.map(function (u) { return [u, +u.dataset.t, u.dataset.p]; });
    var now = -1, goal = 0, running = false, before = 0;
    function part(v) { v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v); }
    function draw() {
      var n = 0.4 + now * 0.6;
      limbs.forEach(function (l) { var v = part((n - l[1]) / l[2]); l[0].style.transform = "scale(" + v + ")"; });
      green.forEach(function (l) { var v = part((n - l[1]) / 0.14); l[0].setAttribute("transform", l[2] + " scale(" + v + ")"); });
    }
    function aim() {
      var r = trunk.getBoundingClientRect(), high = innerHeight, mid = r.top + r.height / 2;
      var from = Math.min(high * 0.98, mid + window.scrollY), to = Math.min(high * 0.5, from - 260);
      goal = Math.max(0, Math.min(1, (from - mid) / (from - to)));
    }
    function step(t) {
      var d = Math.min(50, t - before || 16); before = t;
      now += (goal - now) * (1 - Math.exp(-d / 130));
      if (Math.abs(goal - now) < 0.0008) now = goal;
      draw();
      if (now !== goal) requestAnimationFrame(step); else running = false;
    }
    function go() { aim(); if (!running && now !== goal) { running = true; before = performance.now(); requestAnimationFrame(step); } }
    aim(); now = goal; draw();
    window.addEventListener("scroll", go, { passive: true });
    window.addEventListener("resize", go);
  })(one(".trunk"));

  new IntersectionObserver(function (e) { root.classList.toggle("at-end", e[0].isIntersecting); }).observe(one(".copy"));
})();
